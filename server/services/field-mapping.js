const FIELD_TYPE = {
  TEXT: 1,
  NUMBER: 2,
  SINGLE_SELECT: 3,
  MULTI_SELECT: 4,
  DATE: 5,
  BARCODE: 6,
  CHECKBOX: 7,
  CURRENCY: 8,
  PHONE: 9,
  HYPERLINK: 10,
  PROGRESS: 11,
  RATING: 12,
};

const FEISHO_TYPE_OPTIONS = [
  { value: FIELD_TYPE.TEXT, label: '多行文本' },
  { value: FIELD_TYPE.NUMBER, label: '数字' },
  { value: FIELD_TYPE.SINGLE_SELECT, label: '单选' },
  { value: FIELD_TYPE.MULTI_SELECT, label: '多选' },
  { value: FIELD_TYPE.DATE, label: '日期' },
  { value: FIELD_TYPE.BARCODE, label: '条形码' },
  { value: FIELD_TYPE.CHECKBOX, label: '复选框' },
  { value: FIELD_TYPE.CURRENCY, label: '货币' },
  { value: FIELD_TYPE.PHONE, label: '电话号码' },
  { value: FIELD_TYPE.HYPERLINK, label: '超链接' },
  { value: FIELD_TYPE.PROGRESS, label: '进度' },
  { value: FIELD_TYPE.RATING, label: '评分' },
];

function normalizeMysqlType(mysqlType) {
  return mysqlType.toUpperCase().split('(')[0].trim();
}

function mysqlTypeToFeishoType(mysqlType) {
  const baseType = normalizeMysqlType(mysqlType);

  if (baseType === 'TINYINT' && /^tinyint\(1\)/i.test(mysqlType)) {
    return { fieldType: FIELD_TYPE.CHECKBOX, property: {} };
  }
  if (baseType === 'BOOLEAN') {
    return { fieldType: FIELD_TYPE.CHECKBOX, property: {} };
  }

  const integerTypes = ['TINYINT', 'SMALLINT', 'INT', 'INTEGER', 'MEDIUMINT', 'BIGINT'];
  if (integerTypes.includes(baseType)) {
    return { fieldType: FIELD_TYPE.NUMBER, property: { formatter: '0' } };
  }

  const decimalTypes = ['FLOAT', 'DOUBLE', 'DECIMAL', 'NUMERIC'];
  if (decimalTypes.includes(baseType)) {
    return { fieldType: FIELD_TYPE.NUMBER, property: { formatter: '0.00' } };
  }

  if (baseType === 'DATE') {
    return { fieldType: FIELD_TYPE.DATE, property: { formatter: 'yyyy/MM/dd' } };
  }

  if (baseType === 'DATETIME' || baseType === 'TIMESTAMP') {
    return { fieldType: FIELD_TYPE.DATE, property: { formatter: 'yyyy/MM/dd HH:mm' } };
  }

  if (baseType === 'SET') {
    return { fieldType: FIELD_TYPE.MULTI_SELECT, property: {} };
  }

  if (baseType === 'ENUM') {
    return { fieldType: FIELD_TYPE.SINGLE_SELECT, property: {} };
  }

  if (['BLOB', 'TINYBLOB', 'MEDIUMBLOB', 'LONGBLOB', 'BINARY', 'VARBINARY'].includes(baseType)) {
    return null;
  }

  const textTypes = ['VARCHAR', 'CHAR', 'TEXT', 'TINYTEXT', 'MEDIUMTEXT', 'LONGTEXT', 'JSON', 'TIME'];
  if (textTypes.includes(baseType)) {
    return { fieldType: FIELD_TYPE.TEXT, property: {} };
  }

  return { fieldType: FIELD_TYPE.TEXT, property: {} };
}

function generateFieldId(columnName) {
  let id = 'fid_' + columnName.replace(/[^a-zA-Z0-9_]/g, '_');
  if (id.length > 50) {
    id = id.substring(0, 50);
  }
  return id;
}

function generateFieldMappings(columns, primaryKeys) {
  const mappings = [];

  for (const col of columns) {
    const mapping = mysqlTypeToFeishoType(col.Type);
    if (!mapping) continue;

    const fieldId = generateFieldId(col.Field);
    const isPrimary = col.Key === 'PRI';

    mappings.push({
      sourceField: col.Field,
      sourceType: col.Type,
      targetFieldId: fieldId,
      targetFieldName: col.Field,
      targetFieldType: mapping.fieldType,
      isPrimary,
      property: mapping.property,
    });
  }

  if (!mappings.some(m => m.isPrimary) && mappings.length > 0) {
    mappings[0].isPrimary = true;
  }

  return mappings;
}

function formatRecordValue(value, fieldType) {
  if (value === null || value === undefined) {
    return '';
  }

  switch (fieldType) {
    case FIELD_TYPE.CHECKBOX:
      return Boolean(value);
    case FIELD_TYPE.NUMBER:
      return Number(value);
    case FIELD_TYPE.DATE: {
      if (value instanceof Date) {
        return value.getTime();
      }
      if (typeof value === 'string') {
        return new Date(value).getTime();
      }
      return value;
    }
    case FIELD_TYPE.MULTI_SELECT: {
      if (typeof value === 'string') {
        return value.split(',').map(s => s.trim());
      }
      if (Array.isArray(value)) {
        return value;
      }
      return [String(value)];
    }
    case FIELD_TYPE.SINGLE_SELECT:
      return String(value);
    default:
      return String(value);
  }
}

module.exports = {
  FIELD_TYPE,
  FEISHO_TYPE_OPTIONS,
  mysqlTypeToFeishoType,
  generateFieldId,
  generateFieldMappings,
  formatRecordValue,
};
