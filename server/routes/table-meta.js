const express = require('express');
const { judgeEncryptSignValid } = require('../request-sign');
const mysqlService = require('../services/mysql');
const { generateFieldMappings } = require('../services/field-mapping');

const router = express.Router();

router.post('/', async (req, res) => {
  if (!judgeEncryptSignValid(req)) {
    return res.json({ code: 1254403, msg: { zh: '签名验证失败', en: 'Signature verification failed' } });
  }

  try {
    const params = typeof req.body.params === 'string' ? JSON.parse(req.body.params) : req.body.params;
    const datasourceConfig = typeof params.datasourceConfig === 'string'
      ? JSON.parse(params.datasourceConfig)
      : params.datasourceConfig;

    const { host, port, username, password, database, tableName, fieldMappings } = datasourceConfig;

    if (!host || !username || !database || !tableName) {
      return res.json({ code: 1254400, msg: { zh: '缺少必要配置参数', en: 'Missing required config' } });
    }

    const columns = await mysqlService.getTableSchema({ host, port, username, password }, database, tableName);
    const primaryKeys = await mysqlService.getPrimaryKey({ host, port, username, password }, database, tableName);

    let fields;
    if (fieldMappings && fieldMappings.length > 0) {
      fields = fieldMappings.map(m => ({
        fieldID: m.targetFieldId,
        fieldName: m.targetFieldName,
        fieldType: m.targetFieldType,
        isPrimary: !!m.isPrimary,
        property: m.property || {},
      }));
    } else {
      const autoMappings = generateFieldMappings(columns, primaryKeys);
      fields = autoMappings.map(m => ({
        fieldID: m.targetFieldId,
        fieldName: m.targetFieldName,
        fieldType: m.targetFieldType,
        isPrimary: !!m.isPrimary,
        property: m.property || {},
      }));
    }

    const primaryField = fields.find(f => f.isPrimary);
    if (primaryField && ![1, 2, 5, 6, 8, 9, 10].includes(primaryField.fieldType)) {
      primaryField.isPrimary = false;
      const textField = fields.find(f => [1, 2, 5].includes(f.fieldType));
      if (textField) textField.isPrimary = true;
    }

    res.json({
      code: 0,
      msg: { zh: '成功', en: 'success' },
      data: {
        tableName,
        fields,
      },
    });
  } catch (err) {
    res.json({
      code: 1254500,
      msg: { zh: `获取表结构失败: ${err.message}`, en: `Failed to get table meta: ${err.message}` },
    });
  }
});

module.exports = router;
