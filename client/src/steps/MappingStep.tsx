import React from 'react';
import { Table, Input, Select, Radio, Button, Checkbox, Tag } from 'antd';
import { FieldMapping } from '../services/api';

const FEISHO_TYPE_OPTIONS = [
  { value: 1, label: '多行文本' },
  { value: 2, label: '数字' },
  { value: 3, label: '单选' },
  { value: 4, label: '多选' },
  { value: 5, label: '日期' },
  { value: 6, label: '条形码' },
  { value: 7, label: '复选框' },
  { value: 8, label: '货币' },
  { value: 9, label: '电话号码' },
  { value: 10, label: '超链接' },
  { value: 11, label: '进度' },
  { value: 12, label: '评分' },
];

interface Props {
  fieldMappings: FieldMapping[];
  onChange: (mappings: FieldMapping[]) => void;
  onNext: () => void;
  onPrev: () => void;
}

const MappingStep: React.FC<Props> = ({ fieldMappings, onChange, onNext, onPrev }) => {
  const primaryField = fieldMappings.find(m => m.isPrimary);
  const primaryTypes = [1, 2, 5, 6, 8, 9, 10];

  const handleFieldChange = (index: number, key: string, value: any) => {
    const newMappings = [...fieldMappings];
    newMappings[index] = { ...newMappings[index], [key]: value };

    if (key === 'isPrimary' && value === true) {
      newMappings.forEach((m, i) => {
        if (i !== index) m.isPrimary = false;
      });
    }

    onChange(newMappings);
  };

  const handleSkip = (index: number, skipped: boolean) => {
    const newMappings = [...fieldMappings];
    newMappings[index] = { ...newMappings[index], skipped };
    if (skipped && newMappings[index].isPrimary) {
      newMappings[index].isPrimary = false;
      const first = newMappings.find(m => !m.skipped && primaryTypes.includes(m.targetFieldType));
      if (first) first.isPrimary = true;
    }
    onChange(newMappings);
  };

  const activeMappings = fieldMappings.filter(m => !m.skipped);
  const hasPrimary = activeMappings.some(m => m.isPrimary);

  const columns = [
    {
      title: '同步',
      dataIndex: 'skipped',
      width: 60,
      render: (_: any, __: any, index: number) => (
        <Checkbox checked={!fieldMappings[index].skipped} onChange={e => handleSkip(index, !e.target.checked)} />
      ),
    },
    {
      title: 'MySQL 字段',
      dataIndex: 'sourceField',
      width: 150,
      render: (val: string) => <strong>{val}</strong>,
    },
    {
      title: 'MySQL 类型',
      dataIndex: 'sourceType',
      width: 130,
      render: (val: string) => <Tag>{val}</Tag>,
    },
    {
      title: '飞书字段名',
      dataIndex: 'targetFieldName',
      width: 160,
      render: (val: string, _: any, index: number) => (
        <Input
          size="small"
          value={val}
          onChange={e => handleFieldChange(index, 'targetFieldName', e.target.value)}
          disabled={fieldMappings[index].skipped}
        />
      ),
    },
    {
      title: '飞书字段类型',
      dataIndex: 'targetFieldType',
      width: 150,
      render: (val: number, _: any, index: number) => (
        <Select
          size="small"
          value={val}
          options={FEISHO_TYPE_OPTIONS}
          onChange={v => handleFieldChange(index, 'targetFieldType', v)}
          style={{ width: '100%' }}
          disabled={fieldMappings[index].skipped}
        />
      ),
    },
    {
      title: '主键',
      dataIndex: 'isPrimary',
      width: 70,
      render: (val: boolean, _: any, index: number) => (
        <Radio
          checked={val}
          onChange={e => handleFieldChange(index, 'isPrimary', e.target.checked)}
          disabled={fieldMappings[index].skipped || !primaryTypes.includes(fieldMappings[index].targetFieldType)}
        />
      ),
    },
  ];

  return (
    <div>
      <Table
        columns={columns}
        dataSource={fieldMappings}
        rowKey="sourceField"
        size="small"
        pagination={false}
        scroll={{ y: 320 }}
      />
      <div className="step-actions">
        <Button onClick={onPrev}>上一步</Button>
        <Button type="primary" onClick={onNext} disabled={!hasPrimary || activeMappings.length === 0}>
          下一步
        </Button>
      </div>
    </div>
  );
};

export default MappingStep;
