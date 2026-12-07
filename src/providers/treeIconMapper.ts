import * as vscode from 'vscode';
import { MetadataType } from '../models/treeNode';
// 1C-MetadataTree: begin resolve bundled metadata icons
import * as path from 'path';
// 1C-MetadataTree: end resolve bundled metadata icons

// 1C-MetadataTree: begin themed calculation chart icon
/** Returns the icon for a metadata type, with light and dark assets where needed. */
export function getIconForType(type: MetadataType): vscode.ThemeIcon | { light: vscode.Uri; dark: vscode.Uri } {
  if (type === MetadataType.ChartOfCalculationTypes) {
    const icons = path.resolve(__dirname, '../../resources/metadata-viewer-icons');
    return {
      light: vscode.Uri.file(path.join(icons, 'light', 'chartsOfCalculationType.svg')),
      dark: vscode.Uri.file(path.join(icons, 'dark', 'chartsOfCalculationType.svg')),
    };
  }

  const iconMap: Record<Exclude<MetadataType, MetadataType.ChartOfCalculationTypes>, string> = {
    // 1C-MetadataTree: end themed calculation chart icon
    // Root
    [MetadataType.Configuration]: 'package',
    [MetadataType.ConfigurationPackage]: 'archive',

    // Main types
    [MetadataType.Catalog]: 'book',
    [MetadataType.Document]: 'file-text',
    [MetadataType.Enum]: 'symbol-enum',
    [MetadataType.Report]: 'graph',
    [MetadataType.DataProcessor]: 'gear',
    [MetadataType.ChartOfCharacteristicTypes]: 'symbol-class',
    [MetadataType.ChartOfAccounts]: 'symbol-numeric',
    [MetadataType.InformationRegister]: 'database',
    [MetadataType.AccumulationRegister]: 'archive',
    [MetadataType.AccountingRegister]: 'symbol-ruler',
    [MetadataType.CalculationRegister]: 'symbol-operator',
    [MetadataType.BusinessProcess]: 'git-branch',
    [MetadataType.Task]: 'checklist',
    [MetadataType.ExternalDataSource]: 'cloud',
    [MetadataType.Sequence]: 'list-ordered',
    [MetadataType.Constant]: 'symbol-constant',
    [MetadataType.SessionParameter]: 'symbol-parameter',
    [MetadataType.FilterCriterion]: 'filter',
    [MetadataType.ScheduledJob]: 'watch',
    [MetadataType.FunctionalOption]: 'symbol-boolean',
    [MetadataType.FunctionalOptionsParameter]: 'symbol-variable',
    [MetadataType.SettingsStorage]: 'save',
    [MetadataType.EventSubscription]: 'bell',
    [MetadataType.CommonModule]: 'symbol-module',
    [MetadataType.CommandGroup]: 'folder',
    [MetadataType.Command]: 'terminal',
    [MetadataType.Role]: 'shield',
    [MetadataType.Interface]: 'symbol-interface',
    [MetadataType.Style]: 'paintcan',
    [MetadataType.WebService]: 'globe',
    [MetadataType.HTTPService]: 'server',
    [MetadataType.IntegrationService]: 'plug',
    [MetadataType.Subsystem]: 'folder-library',
    [MetadataType.ExchangePlan]: 'repo-sync',
    [MetadataType.DocumentJournal]: 'notebook',
    [MetadataType.DefinedType]: 'symbol-misc',
    [MetadataType.CommonAttribute]: 'symbol-field',
    [MetadataType.CommonCommand]: 'terminal',
    [MetadataType.CommonForm]: 'layout',
    [MetadataType.CommonPicture]: 'file-media',
    [MetadataType.CommonTemplate]: 'file-code',
    [MetadataType.DocumentNumerator]: 'list-ordered',
    [MetadataType.Language]: 'globe',
    [MetadataType.WSReference]: 'link',
    [MetadataType.XDTOPackage]: 'package',
    [MetadataType.StyleItem]: 'symbol-color',

    // Sub-elements
    [MetadataType.Table]: 'table',
    [MetadataType.Field]: 'symbol-field',
    [MetadataType.Function]: 'symbol-method',
    [MetadataType.Attribute]: 'symbol-field',
    [MetadataType.TabularSection]: 'table',
    [MetadataType.Form]: 'layout',
    [MetadataType.Template]: 'file-code',
    [MetadataType.CommandSubElement]: 'symbol-method',
    [MetadataType.Recurrence]: 'sync',
    [MetadataType.Method]: 'symbol-method',
    [MetadataType.Parameter]: 'symbol-parameter',
    [MetadataType.EnumValue]: 'symbol-enum-member',
    [MetadataType.Dimension]: 'symbol-ruler',
    [MetadataType.Resource]: 'symbol-numeric',
    [MetadataType.URLTemplate]: 'link',
    [MetadataType.Operation]: 'symbol-method',
    [MetadataType.IntegrationServiceChannel]: 'plug',
    [MetadataType.AddressingAttribute]: 'symbol-field',
    [MetadataType.AccountingFlag]: 'symbol-boolean',
    [MetadataType.ExtDimensionAccountingFlag]: 'symbol-boolean',
    [MetadataType.Column]: 'symbol-field',

    // Extensions
    [MetadataType.Extension]: 'extensions',

    // Predefined data
    [MetadataType.PredefinedItem]: 'symbol-constant',

    // Unknown
    [MetadataType.Unknown]: 'question',
  };

  const iconName = iconMap[type] || 'file';
  // 1C-MetadataTree: begin neutral metadata icons
  // Use the ordinary theme icon color for metadata types with colorful symbol defaults.
  const color = type === MetadataType.Enum
    || type === MetadataType.EnumValue
    || type === MetadataType.ChartOfCharacteristicTypes
    || type === MetadataType.CommonAttribute
    || type === MetadataType.Interface
    || type === MetadataType.FunctionalOptionsParameter
    ? new vscode.ThemeColor('icon.foreground')
    : undefined;
  // 1C-MetadataTree: end neutral metadata icons
  return new vscode.ThemeIcon(iconName, color);
}
