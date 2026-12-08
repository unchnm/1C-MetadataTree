// 1C-MetadataTree: groups the document-related root metadata folders in the tree.
import { MetadataType, type TreeNode } from '../models/treeNode';

function isDocumentTypeGroup(node: TreeNode): boolean {
  return node.id === 'Documents' && node.type === MetadataType.Document;
}

function isDocumentAuxiliaryTypeFolder(node: TreeNode): boolean {
  return (node.id === 'DocumentNumerators' && node.type === MetadataType.DocumentNumerator)
    || (node.id === 'Sequences' && node.type === MetadataType.Sequence);
}

export function getDocumentAuxiliaryFolders(node: TreeNode): TreeNode[] {
  // The grouping and the index loader put these two folders before document objects.
  return isDocumentTypeGroup(node) ? (node.children ?? []).slice(0, 2).filter(isDocumentAuxiliaryTypeFolder) : [];
}

export function findDocumentAuxiliaryTypeFolder(root: TreeNode, folderId: string): TreeNode | undefined {
  if (folderId !== 'DocumentNumerators' && folderId !== 'Sequences') {
    return undefined;
  }
  const documents = root.children?.find(isDocumentTypeGroup);
  return documents && getDocumentAuxiliaryFolders(documents).find((folder) => folder.id === folderId);
}

export function isGroupedDocumentTypeFolder(node: TreeNode, root: TreeNode): boolean {
  const parent = node.parent;
  return !!parent && parent.parent === root && isDocumentTypeGroup(parent) && isDocumentAuxiliaryTypeFolder(node);
}

export function groupDocumentTypeFolders(root: TreeNode): void {
  const children = root.children ?? [];
  const documents = children.find(isDocumentTypeGroup);
  if (!documents) {
    return;
  }
  const folders = children.filter(isDocumentAuxiliaryTypeFolder);
  if (folders.length === 0) {
    return;
  }
  for (const folder of folders) {
    folder.parent = documents;
  }
  documents.children = [...folders, ...(documents.children ?? [])];
  root.children = children.filter((child) => !folders.includes(child));
}
