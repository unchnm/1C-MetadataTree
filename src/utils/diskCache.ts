import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { TreeNode, MetadataType } from '../models/treeNode';
import { serializeTree, deserializeTree } from './treeSerializer';
import { Logger } from './logger';
import { CONFIGURATION_XML } from '../constants/fileNames';

interface CacheEntry {
  configPath: string;
  tree: string;
  timestamp?: number; // mtime of Configuration.xml when cache was created
  fileSize?: number; // size in bytes of Configuration.xml when cache was created
  contentHash?: string; // sha256 of Configuration.xml content when cache was created (#245)
  version?: string; // Cache format version for future migrations
  // 1C-MetadataTree: begin cache descriptor identity
  descriptorPath?: string;
  // 1C-MetadataTree: end cache descriptor identity
}

// 1C-MetadataTree: begin cache version with parsed configuration name
const CACHE_VERSION = '1.1';
// 1C-MetadataTree: end cache version with parsed configuration name

function cacheKey(configPath: string): string {
  return crypto.createHash('sha256').update(configPath).digest('hex').slice(0, 16);
}

function getCacheDir(globalStoragePath: string): string {
  const dir = path.join(globalStoragePath, '1cviewer-tree-cache');
  return dir;
}

function getCacheFilePath(globalStoragePath: string, configPath: string): string {
  return path.join(getCacheDir(globalStoragePath), `${cacheKey(configPath)}.json`);
}

/**
 * Load tree from disk cache if present and valid for this configPath.
 * Validates that the configuration descriptor hasn't been modified since cache was created.
 */
export async function loadTreeFromCache(
  globalStoragePath: string,
  configPath: string,
  // 1C-MetadataTree: begin EDT descriptor support
  descriptorPath = path.join(configPath, CONFIGURATION_XML)
  // 1C-MetadataTree: end EDT descriptor support
): Promise<TreeNode | null> {
  try {
    const filePath = getCacheFilePath(globalStoragePath, configPath);
    await fs.promises.access(filePath);
    const raw = await fs.promises.readFile(filePath, 'utf-8');
    const entry = JSON.parse(raw) as CacheEntry;
    
    if (entry.configPath !== configPath || !entry.tree) {
      Logger.debug('Cache entry invalid: path mismatch or empty tree');
      return null;
    }
    
    // 1C-MetadataTree: begin rebuild caches saved before the name was parsed
    if (entry.version !== CACHE_VERSION || entry.descriptorPath !== descriptorPath) {
      return null;
    }
    // 1C-MetadataTree: end rebuild caches saved before the name was parsed

    // 1C-MetadataTree: begin validate the Designer or EDT descriptor
    // Validate cache freshness by checking the configuration descriptor mtime.
    // Only the descriptor needs to be checked: the cache stores the structural tree
    // (type folders + element names only). Individual element details (attributes,
    // properties) are loaded lazily from per-element XML files and are never cached.
    // Changes to e.g. Catalog.xml don't affect the cached structure — only additions
    // or removals of root objects (reflected in Configuration.xml) require invalidation.
    try {
      const stats = await fs.promises.stat(descriptorPath);
      const currentMtime = stats.mtimeMs;
      
      if (entry.timestamp === undefined || Math.abs(currentMtime - entry.timestamp) > 0.001) {
        Logger.info('Cache invalidated: configuration descriptor modified or timestamp mismatch since cache creation');
        return null;
      }
      if (entry.fileSize !== undefined && entry.fileSize !== stats.size) {
        Logger.info('Cache invalidated: configuration descriptor modified since cache creation');
        return null;
      }
      if (!entry.contentHash) {
        Logger.info('Cache invalidated: legacy cache entry without content hash (#245)');
        return null;
      }
      const fileBytes = await fs.promises.readFile(descriptorPath);
      const currentHash = crypto.createHash('sha256').update(fileBytes).digest('hex');
      if (currentHash !== entry.contentHash) {
        Logger.info('Cache invalidated: configuration descriptor content hash mismatch (#245)');
        return null;
      }
    } catch (err) {
      // The descriptor doesn't exist or can't be accessed - invalidate cache
      Logger.debug('Cache invalidated: configuration descriptor not accessible');
      return null;
    }

    // 1C-MetadataTree: end validate the Designer or EDT descriptor

    const root = deserializeTree(entry.tree);

    // Language metadata was added to Configuration roots after the initial cache format.
    // Rebuild older roots once so language-sensitive providers can use cached lookups only.
    if (root.type === MetadataType.Configuration
      && root.properties?.bslLanguage !== 'ru' && root.properties?.bslLanguage !== 'en') {
      Logger.info('Cache invalidated: Configuration root is missing its BSL language');
      return null;
    }

    // MIGRATION: Normalize filePath for Configuration root nodes loaded from cache
    // Old cache may have filePath = directory or ConfigDumpInfo.xml; normalize to Configuration.xml in configDir
    // 1C-MetadataTree: begin restrict XML path migration to Designer
    const isDesignerDescriptor = path.basename(descriptorPath) === CONFIGURATION_XML;
    if (isDesignerDescriptor && root.type === MetadataType.Configuration && root.filePath) {
    // 1C-MetadataTree: end restrict XML path migration to Designer
      if (!root.filePath.endsWith('.xml')) {
        root.filePath = path.join(root.filePath, CONFIGURATION_XML);
        Logger.info('Migrated Configuration root filePath to Configuration.xml');
      } else if (path.basename(root.filePath) !== CONFIGURATION_XML) {
        root.filePath = path.join(path.dirname(root.filePath), CONFIGURATION_XML);
        Logger.info('Normalized Configuration root filePath to Configuration.xml in configDir');
      }
    }
    
    Logger.info('Tree loaded from disk cache', { configPath: configPath.slice(-40) });
    return root;
  } catch (error) {
    Logger.debug('Failed to load tree from disk cache', error);
    return null;
  }
}

/**
 * Save tree to disk cache (structure-only tree is small).
 * Stores the configuration descriptor timestamp for cache validation.
 */
export async function saveTreeToCache(
  globalStoragePath: string,
  configPath: string,
  root: TreeNode,
  expectedContentHash?: string,
  // 1C-MetadataTree: begin EDT descriptor support
  descriptorPath = path.join(configPath, CONFIGURATION_XML)
  // 1C-MetadataTree: end EDT descriptor support
): Promise<void> {
  try {
    const dir = getCacheDir(globalStoragePath);
    const snapshotHash = expectedContentHash
      ?? (typeof root.properties?.contentHash === 'string' ? root.properties.contentHash : undefined);
    await fs.promises.mkdir(dir, { recursive: true });
    const filePath = getCacheFilePath(globalStoragePath, configPath);
    
    // 1C-MetadataTree: begin capture the descriptor fingerprint before saving
    // Get the configuration descriptor fingerprint for cache validation.
    let timestamp: number | undefined;
    let fileSize: number | undefined;
    let contentHash: string | undefined;
    try {
      const stats = await fs.promises.stat(descriptorPath);
      timestamp = stats.mtimeMs;
      fileSize = stats.size;
      const fileBytes = await fs.promises.readFile(descriptorPath);
      contentHash = crypto.createHash('sha256').update(fileBytes).digest('hex');
      if (snapshotHash && contentHash !== snapshotHash) {
        Logger.warn('Skipping tree cache save: configuration descriptor changed between parsing and cache publication (#245)', {
          configPath: configPath.slice(-40),
          snapshotHash,
          currentHash: contentHash,
        });
        try {
          await fs.promises.unlink(filePath);
        } catch {
          /* ignore */
        }
        return;
      }
    } catch {
      // If we can't get timestamp, cache will still work but won't validate freshness
      Logger.debug('Could not get configuration descriptor timestamp for cache');
      if (snapshotHash) {
        try {
          await fs.promises.unlink(filePath);
        } catch {
          /* ignore */
        }
        return;
      }
    }
    
    // 1C-MetadataTree: end capture the descriptor fingerprint before saving

    const entry: CacheEntry = { 
      configPath, 
      tree: serializeTree(root),
      timestamp,
      fileSize,
      contentHash,
      version: CACHE_VERSION,
      // 1C-MetadataTree: begin cache descriptor identity
      descriptorPath,
      // 1C-MetadataTree: end cache descriptor identity
    };
    await fs.promises.writeFile(filePath, JSON.stringify(entry), 'utf-8');
    Logger.info('Tree saved to disk cache', { configPath: configPath.slice(-40) });
  } catch (error) {
    Logger.warn('Failed to save tree cache', error);
  }
}

/**
 * Clear cache for a specific configuration path.
 */
export async function invalidateTreeCache(globalStoragePath: string, configPath: string): Promise<void> {
  try {
    const filePath = getCacheFilePath(globalStoragePath, configPath);
    await fs.promises.unlink(filePath).catch(() => {});
    Logger.info('Tree cache invalidated', { configPath: configPath.slice(-40) });
  } catch (error) {
    Logger.warn('Failed to invalidate tree cache', error);
  }
}

/**
 * Clear all tree cache files for this extension.
 */
export async function clearTreeCache(globalStoragePath: string): Promise<void> {
  try {
    const dir = getCacheDir(globalStoragePath);
    const files = await fs.promises.readdir(dir).catch(() => []);
    for (const f of files) {
      if (f.endsWith('.json')) {
        await fs.promises.unlink(path.join(dir, f)).catch((err) => {
          Logger.warn(`Failed to delete cache file ${f}`, err);
        });
      }
    }
    Logger.info('Tree disk cache cleared');
  } catch (error) {
    Logger.warn('Failed to clear tree cache', error);
  }
}
