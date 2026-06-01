import React from 'react';
import { Descriptions, Table, Tag, Button } from 'antd';
import { ConnectionConfig, FieldMapping } from '../services/api';

interface Props {
  connection: ConnectionConfig;
  database: string;
  tableName: string;
  fieldMappings: FieldMapping[];
  onConfirm: () => void;
  onPrev: () => void;
}

const TYPE_LABELS: Record<number, string> = {
  1: '多行文本', 2: '数字', 3: '单选', 4: '多选', 5: '日期',
  6: '条形码', 7: '复选框', 8: '货币', 9: '电话号码', 10: '超链接',
  11: '进度', 12: '评分',
};

const ReviewStep: React.FC<Props> = ({ connection, database, tableName, fieldMappings, onConfirm, onPrev }) => {
  const activeMappings = fieldMappings.filter(m => !m.skipped);

  const fieldColumns = [
    { title: 'MySQL 字段', dataIndex: 'sourceField', key: 'source' },
    { title: 'MySQL 类型', dataIndex: 'sourceType', key: 'type', render: (v: string) => <Tag>{v}</Tag> },
    { title: '飞书字段名', dataIndex: 'targetFieldName', key: 'target' },
    { title: '飞书类型', dataIndex: 'targetFieldType', key: 'feishuType', render: (v: number) => TYPE_LABELS[v] || v },
    { title: '主键', dataIndex: 'isPrimary', key: 'primary', render: (v: boolean) => v ? '是' : '' },
  ];

  return (
    <div>
      <Descriptions title="连接信息" bordered size="small" column={2} style={{ marginBottom: 24 }}>
        <Descriptions.Item label="名称">{connection.name}</Descriptions.Item>
        <Descriptions.Item label="主机">{connection.host}:{connection.port}</Descriptions.Item>
        <Descriptions.Item label="用户名">{connection.username}</Descriptions.Item>
        <Descriptions.Item label="数据库">{database}</Descriptions.Item>
        <Descriptions.Item label="同步表">{tableName}</Descriptions.Item>
        <Descriptions.Item label="同步字段数">{activeMappings.length}</Descriptions.Item>
      </Descriptions>

      <Table
        title={() => '字段映射'}
        columns={fieldColumns}
        dataSource={activeMappings}
        rowKey="sourceField"
        size="small"
        pagination={false}
      />

      <div className="step-actions">
        <Button onClick={onPrev}>上一步</Button>
        <Button type="primary" onClick={onConfirm}>确认并同步</Button>
      </div>
    </div>
  );
};

export default ReviewStep;
