// 1C-MetadataTree: reads the configuration's technical name for the tree root.
import { XmlParser } from '../parsers/xmlParser';

function child(parent: unknown, name: string): unknown {
  if (!parent || typeof parent !== 'object') {
    return undefined;
  }
  return Object.entries(parent).find(([key]) => key === name || key.endsWith(`:${name}`))?.[1];
}

export async function readConfigurationRootName(filePath: string | undefined): Promise<string | undefined> {
  if (!filePath) {
    return undefined;
  }
  try {
    const xml = await XmlParser.parseFileAsync(filePath);
    const configuration = child(child(xml, 'MetaDataObject') ?? xml, 'Configuration');
    const name = child(child(configuration, 'Properties'), 'Name') ?? child(configuration, 'name');
    return typeof name === 'string' ? name.trim() || undefined : undefined;
  } catch {
    return undefined;
  }
}
