export interface ConnectionConfig {
  id?: string;
  name: string;
  host: string;
  port: number;
  username: string;
  password: string;
  database?: string;
}

export interface FieldMapping {
  sourceField: string;
  sourceType: string;
  targetFieldId: string;
  targetFieldName: string;
  targetFieldType: number;
  isPrimary: boolean;
  property?: Record<string, any>;
  skipped?: boolean;
}

export interface DatasourceConfig {
  connectionId: string;
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  tableName: string;
  fieldMappings: FieldMapping[];
}

const API_BASE = '/api';

async function request(url: string, options?: RequestInit) {
  const resp = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return resp.json();
}

export const api = {
  listConnections: () => request('/connections'),

  saveConnection: (conn: ConnectionConfig) =>
    request('/connections', {
      method: 'POST',
      body: JSON.stringify(conn),
    }),

  updateConnection: (id: string, conn: Partial<ConnectionConfig>) =>
    request(`/connections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(conn),
    }),

  deleteConnection: (id: string) =>
    request(`/connections/${id}`, { method: 'DELETE' }),

  testConnection: (config: { host: string; port: number; username: string; password: string }) =>
    request('/connections/test', {
      method: 'POST',
      body: JSON.stringify(config),
    }),

  listDatabases: (connectionId: string) =>
    request(`/connections/${connectionId}/databases`),

  listTables: (connectionId: string, db: string) =>
    request(`/connections/${connectionId}/tables?db=${encodeURIComponent(db)}`),

  getTableSchema: (connectionId: string, db: string, table: string) =>
    request(`/connections/${connectionId}/schema?db=${encodeURIComponent(db)}&table=${encodeURIComponent(table)}`),
};
