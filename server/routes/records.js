const express = require('express');
const { judgeEncryptSignValid } = require('../request-sign');
const mysqlService = require('../services/mysql');
const { formatRecordValue, FIELD_TYPE } = require('../services/field-mapping');

const PAGE_SIZE = 1000;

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

    const offset = parseInt(params.pageToken || '0', 10);
    const connConfig = { host, port, username, password };

    const rows = await mysqlService.getTableRecords(connConfig, database, tableName, offset, PAGE_SIZE + 1);
    const hasMore = rows.length > PAGE_SIZE;
    const pageRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;

    const primaryMapping = (fieldMappings || []).find(m => m.isPrimary);
    const mappingMap = {};
    for (const m of fieldMappings || []) {
      mappingMap[m.sourceField] = m;
    }

    const primaryKeyCols = primaryMapping ? [primaryMapping.sourceField] : [];

    const records = pageRows.map((row, index) => {
      const primaryValue = primaryKeyCols.length > 0
        ? String(row[primaryKeyCols[0]] ?? index + offset)
        : String(index + offset);
      const primaryID = primaryValue.replace(/[^a-zA-Z0-9_]/g, '_').substring(0, 100);

      const data = {};
      for (const m of fieldMappings || []) {
        const value = row[m.sourceField];
        data[m.targetFieldId] = formatRecordValue(value, m.targetFieldType);
      }

      return { primaryID, data };
    });

    res.json({
      code: 0,
      msg: { zh: '成功', en: 'success' },
      data: {
        hasMore,
        nextPageToken: hasMore ? String(offset + PAGE_SIZE) : '',
        records,
      },
    });
  } catch (err) {
    res.json({
      code: 1254500,
      msg: { zh: `获取记录失败: ${err.message}`, en: `Failed to get records: ${err.message}` },
    });
  }
});

module.exports = router;
