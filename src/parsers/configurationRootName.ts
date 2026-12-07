// 1C-MetadataTree: extracts a configuration's technical name from its parsed descriptor.

function child(parent: unknown, name: string): unknown {
  if (!parent || typeof parent !== 'object') {
    return undefined;
  }
  return Object.entries(parent).find(([key]) => key === name || key.endsWith(`:${name}`))?.[1];
}

export function extractConfigurationRootName(xml: Record<string, unknown>): string | undefined {
  const configuration = child(child(xml, 'MetaDataObject') ?? xml, 'Configuration');
  const name = child(child(configuration, 'Properties'), 'Name') ?? child(configuration, 'name');
  return typeof name === 'string' ? name.trim() || undefined : undefined;
}
