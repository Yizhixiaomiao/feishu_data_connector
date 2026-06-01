import React, { useEffect, useState } from 'react';
import { Select, Button, Spin, message } from 'antd';
import { api, ConnectionConfig, FieldMapping } from '../services/api';

interface Props {
  connection: ConnectionConfig;
  onNext: (database: string, tableName: string, fieldMappings: FieldMapping[]) => void;
  onPrev: () => void;
  initialDatabase?: string;
  initialTable?: string;
}

const TableStep: React.FC<Props> = ({ connection, onNext, onPrev, initialDatabase, initialTable }) => {
  const [databases, setDatabases] = useState<string[]>([]);
  const [tables, setTables] = useState<string[]>([]);
  const [selectedDb, setSelectedDb] = useState(initialDatabase || connection.database || '');
  const [selectedTable, setSelectedTable] = useState(initialTable || '');
  const [loadingDb, setLoadingDb] = useState(false);
  const [loadingTable, setLoadingTable] = useState(false);
  const [loadingSchema, setLoadingSchema] = useState(false);

  useEffect(() => {
    if (connection.id) {
      loadDatabases();
    }
  }, [connection.id]);

  useEffect(() => {
    if (selectedDb && connection.id) {
      loadTables();
    }
  }, [selectedDb, connection.id]);

  const loadDatabases = async () => {
    if (!connection.id) return;
    setLoadingDb(true);
    try {
      const res = await api.listDatabases(connection.id);
      console.log('[loadDatabases] response:', JSON.stringify(res));
      console.log('[loadDatabases] selectedDb:', selectedDb, 'connection.database:', connection.database);
      if (res.code === 0) {
        setDatabases(res.data);
        console.log('[loadDatabases] set databases:', res.data);
        // Auto-select if: (1) connection has a matching database, or (2) only one database available
        if (!selectedDb) {
          if (connection.database && res.data.includes(connection.database)) {
            setSelectedDb(connection.database);
          } else if (res.data.length === 1) {
            setSelectedDb(res.data[0]);
          }
        }
      } else {
        console.error('[loadDatabases] API returned non-zero code:', res.code, res.msg);
      }
    } catch (err) {
      console.error('[loadDatabases] fetch error:', err);
    } finally {
      setLoadingDb(false);
    }
  };

  const loadTables = async () => {
    if (!connection.id) return;
    setLoadingTable(true);
    setTables([]);
    setSelectedTable('');
    try {
      const res = await api.listTables(connection.id, selectedDb);
      if (res.code === 0) {
        setTables(res.data);
      }
    } finally {
      setLoadingTable(false);
    }
  };

  const handleNext = async () => {
    if (!connection.id || !selectedDb || !selectedTable) {
      message.warning('请选择数据库和表');
      return;
    }
    setLoadingSchema(true);
    try {
      const res = await api.getTableSchema(connection.id, selectedDb, selectedTable);
      if (res.code === 0) {
        onNext(selectedDb, selectedTable, res.data.fieldMappings);
      } else {
        message.error(res.msg?.zh || '获取表结构失败');
      }
    } finally {
      setLoadingSchema(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'block', marginBottom: 4 }}>选择数据库</label>
        <Select
          style={{ width: '100%' }}
          placeholder="请选择数据库"
          loading={loadingDb}
          value={selectedDb || undefined}
          onChange={setSelectedDb}
          showSearch
          options={databases.map(db => ({ label: db, value: db }))}
        />
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'block', marginBottom: 4 }}>选择表</label>
        <Select
          style={{ width: '100%' }}
          placeholder="请选择表"
          loading={loadingTable}
          value={selectedTable || undefined}
          onChange={setSelectedTable}
          showSearch
          disabled={!selectedDb}
          options={tables.map(t => ({ label: t, value: t }))}
        />
      </div>
      <div className="step-actions">
        <Button onClick={onPrev}>上一步</Button>
        <Button type="primary" onClick={handleNext} loading={loadingSchema} disabled={!selectedTable}>
          下一步
        </Button>
      </div>
    </div>
  );
};

export default TableStep;
