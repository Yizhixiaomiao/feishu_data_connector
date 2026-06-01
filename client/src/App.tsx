import React, { useEffect, useState } from 'react';
import { Steps, message } from 'antd';
import { bitable } from '@lark-base-open/connector-api';
import ConnectionStep from './steps/ConnectionStep';
import TableStep from './steps/TableStep';
import MappingStep from './steps/MappingStep';
import ReviewStep from './steps/ReviewStep';
import { ConnectionConfig, FieldMapping, DatasourceConfig } from './services/api';

const App: React.FC = () => {
  const [current, setCurrent] = useState(0);
  const [connection, setConnection] = useState<ConnectionConfig | null>(null);
  const [database, setDatabase] = useState('');
  const [tableName, setTableName] = useState('');
  const [fieldMappings, setFieldMappings] = useState<FieldMapping[]>([]);

  useEffect(() => {
    bitable.getConfig().then((config: any) => {
      if (config) {
        try {
          const parsed = typeof config === 'string' ? JSON.parse(config) : config;
          if (parsed.host) {
            setConnection(parsed);
            setDatabase(parsed.database || '');
            setTableName(parsed.tableName || '');
            if (parsed.fieldMappings?.length) {
              setFieldMappings(parsed.fieldMappings);
              setCurrent(3);
            }
          }
        } catch {}
      }
    });
  }, []);

  const handleConnectionNext = (config: ConnectionConfig) => {
    setConnection(config);
    setCurrent(1);
  };

  const handleTableNext = (db: string, table: string, mappings: FieldMapping[]) => {
    setDatabase(db);
    setTableName(table);
    setFieldMappings(mappings);
    setCurrent(2);
  };

  const handleConfirm = () => {
    if (!connection) return;

    const activeMappings = fieldMappings.filter(m => !m.skipped);

    const datasourceConfig: DatasourceConfig = {
      connectionId: connection.id || '',
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password: connection.password,
      database,
      tableName,
      fieldMappings: activeMappings.map(m => ({
        sourceField: m.sourceField,
        sourceType: m.sourceType,
        targetFieldId: m.targetFieldId,
        targetFieldName: m.targetFieldName,
        targetFieldType: m.targetFieldType,
        isPrimary: m.isPrimary,
        property: m.property || {},
      })),
    };

    bitable.saveConfigAndGoNext(datasourceConfig as any);
    message.success('配置已保存，即将开始同步');
  };

  const steps = [
    { title: '数据库连接' },
    { title: '选择表' },
    { title: '字段映射' },
    { title: '确认' },
  ];

  return (
    <div>
      <Steps current={current} items={steps} size="small" />
      <div className="step-content">
        {current === 0 && (
          <ConnectionStep
            onNext={handleConnectionNext}
            initialConfig={connection}
          />
        )}
        {current === 1 && connection && (
          <TableStep
            connection={connection}
            onNext={handleTableNext}
            onPrev={() => setCurrent(0)}
            initialDatabase={database}
            initialTable={tableName}
          />
        )}
        {current === 2 && (
          <MappingStep
            fieldMappings={fieldMappings}
            onChange={setFieldMappings}
            onNext={() => setCurrent(3)}
            onPrev={() => setCurrent(1)}
          />
        )}
        {current === 3 && connection && (
          <ReviewStep
            connection={connection}
            database={database}
            tableName={tableName}
            fieldMappings={fieldMappings}
            onConfirm={handleConfirm}
            onPrev={() => setCurrent(2)}
          />
        )}
      </div>
    </div>
  );
};

export default App;
