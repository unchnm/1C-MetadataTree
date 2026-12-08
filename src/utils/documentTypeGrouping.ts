// 1C-MetadataTree: groups the document-related root metadata folders in the tree.
import { MetadataType, type TreeNode } from '../models/treeNode';

export function isDocumentTypeGroup(node: TreeNode): boolean {
  return node.id === 'Documents' && node.type === MetadataType.Document;
}

function isDocumentAuxiliaryTypeFolder(node: TreeNode): boolean {
  return (node.id === 'DocumentNumerators' && node.type === MetadataType.DocumentNumerator)
    || (node.id === 'Sequences' && node.type === MetadataType.Sequence);
}

export function getDocumentAuxiliaryFolders(node: TreeNode): TreeNode[] {
  if (!isDocumentTypeGroup(node)) {
    return [];
  }
  // The grouping and the index loader both put these folders before the documents.
  const folders: TreeNode[] = [];
  for (const child of node.children ?? []) {
    if (!isDocumentAuxiliaryTypeFolder(child)) {
      break;
    }
    folders.push(child);
  }
  return folders;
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

/** Restore the type folders before normalizing, including on repeated normalization. */
export function ungroupDocumentTypeFolders(root: TreeNode): void {
  const children = root.children ?? [];
  const documents = children.find(isDocumentTypeGroup);
  if (!documents) {
    return;
  }
  const folders = getDocumentAuxiliaryFolders(documents);
  documents.children = documents.children?.filter((child) => !folders.includes(child));
  for (const folder of folders) {
    folder.parent = root;
    children.push(folder);
  }
}

export function groupDocumentTypeFolders(root: TreeNode): void {
  const children = root.children ?? [];
  const documents = children.find(isDocumentTypeGroup);
  if (!documents) {
    return;
  }
  const folders = children.filter(isDocumentAuxiliaryTypeFolder);
  for (const folder of folders) {
    folder.parent = documents;
  }
  documents.children = [...folders, ...(documents.children ?? [])];
  root.children = children.filter((child) => !folders.includes(child));
}
