import React, { useEffect, useState } from 'react';
import { Button, Form, Input, InputNumber, Card, List, message, Space, Popconfirm } from 'antd';
import { api, ConnectionConfig } from '../services/api';

interface Props {
  onNext: (config: ConnectionConfig) => void;
  initialConfig?: ConnectionConfig | null;
}

const ConnectionStep: React.FC<Props> = ({ onNext, initialConfig }) => {
  const [form] = Form.useForm();
  const [connections, setConnections] = useState<ConnectionConfig[]>([]);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConnections();
  }, []);

  useEffect(() => {
    if (initialConfig) {
      form.setFieldsValue(initialConfig);
    }
  }, [initialConfig]);

  const loadConnections = async () => {
    const res = await api.listConnections();
    if (res.code === 0) setConnections(res.data);
  };

  const handleTest = async () => {
    try {
      const values = await form.validateFields();
      setTesting(true);
      const res = await api.testConnection(values);
      if (res.code === 0 && res.data?.success) {
        message.success('连接成功');
      } else {
        message.error(res.msg?.zh || '连接失败');
      }
    } catch {
      // validation error
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const res = await api.saveConnection(values);
      if (res.code === 0) {
        message.success('保存成功');
        loadConnections();
        onNext({ ...values, id: res.data.id });
      } else {
        message.error(res.msg?.zh || '保存失败');
      }
    } catch {
      // validation error
    } finally {
      setSaving(false);
    }
  };

  const handleSelectConnection = (conn: any) => {
    const full = { ...conn };
    form.setFieldsValue({
      id: full.id,
      name: full.name,
      host: full.host,
      port: full.port,
      username: full.username,
      password: full.password || '',
      database: full.database || '',
    });
  };

  const handleDelete = async (id: string) => {
    await api.deleteConnection(id);
    loadConnections();
  };

  const handleNext = async () => {
    try {
      const values = await form.validateFields();
      setTesting(true);
      const res = await api.testConnection(values);
      setTesting(false);
      if (res.code === 0 && res.data?.success) {
        // If connection is not saved yet, save it first to get an id
        if (!values.id) {
          const saveRes = await api.saveConnection(values);
          if (saveRes.code === 0) {
            values.id = saveRes.data.id;
            loadConnections();
          }
        }
        onNext(values);
      } else {
        message.error(res.msg?.zh || '连接失败，请检查配置');
      }
    } catch {
      // validation error
    }
  };

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      {connections.length > 0 && (
        <Card title="已保存的连接" style={{ width: 240, flexShrink: 0 }} size="small">
          <List
            size="small"
            dataSource={connections}
            renderItem={(conn) => (
              <List.Item
                actions={[
                  <Popconfirm title="确定删除?" onConfirm={() => handleDelete(conn.id!)} okText="删除" cancelText="取消">
                    <Button size="small" type="link" danger>删除</Button>
                  </Popconfirm>
                ]}
                onClick={() => handleSelectConnection(conn)}
                style={{ cursor: 'pointer' }}
              >
                <List.Item.Meta title={conn.name} description={`${conn.host}:${conn.port}`} />
              </List.Item>
            )}
          />
        </Card>
      )}
      <div style={{ flex: 1 }}>
        <Form form={form} layout="vertical" initialValues={{ port: 3306 }}>
          <Form.Item name="name" label="连接名称" rules={[{ required: true, message: '请输入连接名称' }]}>
            <Input placeholder="如：生产环境MySQL" />
          </Form.Item>
          <Form.Item name="host" label="主机地址" rules={[{ required: true, message: '请输入主机地址' }]}>
            <Input placeholder="如：localhost 或 192.168.1.100" />
          </Form.Item>
          <Form.Item name="port" label="端口" rules={[{ required: true, message: '请输入端口' }]}>
            <InputNumber min={1} max={65535} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input placeholder="如：root" />
          </Form.Item>
          <Form.Item name="password" label="密码">
            <Input.Password placeholder="数据库密码" />
          </Form.Item>
          <Form.Item name="database" label="默认数据库（可选）">
            <Input placeholder="留空则稍后选择" />
          </Form.Item>
        </Form>
        <Space>
          <Button onClick={handleTest} loading={testing}>测试连接</Button>
          <Button type="primary" ghost onClick={handleSave} loading={saving}>保存连接</Button>
          <Button type="primary" onClick={handleNext} loading={testing}>下一步</Button>
        </Space>
      </div>
    </div>
  );
};

export default ConnectionStep;
