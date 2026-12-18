import * as mariadb from 'mariadb';
import path from 'path';
import fs from 'fs';

export class DbBackchannel {
  private static _instances: { [instanceCode: string]: DbBackchannel } = {};
  private static _central: mariadb.Connection;

  public static getCentral = async () => {
    if (!this._central) {
      this._central = await mariadb.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME,
        multipleStatements: true,
      });
    }
    return this._central;
  }

  public static getByInstanceCode = async (instanceCode: string) => {
    if (!this._instances[instanceCode]) {
      const centralConnection = await this.getCentral();
      const tenantSql = fs.readFileSync(path.join(path.resolve(__dirname, 'sql'), '010-tenants-database-user.sql'), 'utf8')
        .replaceAll('{{UUID}}', instanceCode.substring(4) + '0000000-0000-4000-8000-000000000000')
        .replaceAll('{{CODE}}', instanceCode)
        .replaceAll('{{NAME}}', instanceCode.replace('TEST', 'TEST.'))
      await centralConnection.query(tenantSql);

      let result;
      try {
        result = await centralConnection.query<{ data: { tenancy_db_username: string; tenancy_db_password: string; tenancy_db_name: string } }[]>(
          `SELECT data FROM tenants WHERE instance_code = ?`,
          [instanceCode]
        );
        const { data } = result[0];

        const self = new DbBackchannel();
        // Create pool so that we can reuse connections
        self.tenantConnectionsPool = mariadb.createPool({
          host: process.env.DB_HOST,
          port: Number(process.env.DB_PORT),
          user: data.tenancy_db_username,
          password: data.tenancy_db_password,
          database: data.tenancy_db_name,
          multipleStatements: true,
          connectionLimit: 15
        });
        this._instances[instanceCode] = self;
      } catch (e) {
        console.error(`Error getting conn. pool for ${instanceCode}. Result: ${JSON.stringify(result)}`, e);
      } finally {
        await centralConnection.end()
      }
    }

    return this._instances[instanceCode];
  }

  /**
   * Use the static method `async DbBackchannel.getInstance()` to initialize a new object of this class.
   */
  private constructor() { }
  private tenantConnectionsPool!: mariadb.Pool;

  public async tables(): Promise<void> {
    await this.runSqlFile(path.join(path.resolve(__dirname, 'sql'), '020-tables.sql'));
  }

  public async truncateAll(): Promise<void> {
    await this.runSqlFile(path.join(path.resolve(__dirname, 'sql'), '100-truncate-all.sql'));
  }

  public async seed(): Promise<void> {
    await this.runSqlFile(path.join(path.resolve(__dirname, 'sql'), '120-seed.sql'));
  }

  /** Marks part of the baseline as IdP-managed; undone by the next `seed()`. */
  public async seedIdpManaged(): Promise<void> {
    await this.runSqlFile(path.join(path.resolve(__dirname, 'sql'), '130-idp-managed.sql'));
  }

  /** Adds school-wide role users and a memberless room to the baseline; undone by the next `seed()`. */
  public async seedGlobalRoles(): Promise<void> {
    await this.runSqlFile(path.join(path.resolve(__dirname, 'sql'), '140-global-roles.sql'));
  }

  private async runSqlFile(filePath: string) {
    const sql = fs.readFileSync(filePath, 'utf8');
    await this.query(sql);
  }

  private async query(sql: string | mariadb.QueryOptions, values?: unknown[]) {
    const conn = await this.tenantConnectionsPool.getConnection();
    try {
      await conn.query(sql, values);
    } finally {
      await conn.release();
    }
  }
}
