import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class Init1715000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          { name: 'clerkId', type: 'varchar', isUnique: true },
          { name: 'email', type: 'varchar', isUnique: true },
          { name: 'name', type: 'varchar', isNullable: true },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'skill',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          { name: 'userId', type: 'uuid', isNullable: true },
          { name: 'name', type: 'varchar' },
          { name: 'description', type: 'varchar', default: "''" },
          { name: 'prompt', type: 'text' },
          { name: 'isLibrary', type: 'boolean', default: false },
          { name: 'librarySlug', type: 'varchar', isNullable: true },
          { name: 'version', type: 'integer', default: 1 },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['userId'],
            referencedTableName: 'user',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );
    await queryRunner.createIndex(
      'skill',
      new TableIndex({ name: 'IDX_skill_userId', columnNames: ['userId'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'webhook',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          { name: 'userId', type: 'uuid' },
          { name: 'name', type: 'varchar' },
          { name: 'url', type: 'varchar' },
          { name: 'secret', type: 'varchar' },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['userId'],
            referencedTableName: 'user',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );
    await queryRunner.createIndex(
      'webhook',
      new TableIndex({ name: 'IDX_webhook_userId', columnNames: ['userId'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'endpoint',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          { name: 'userId', type: 'uuid' },
          { name: 'prefix', type: 'varchar' },
          { name: 'webhookId', type: 'uuid', isNullable: true },
          { name: 'active', type: 'boolean', default: true },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['userId'],
            referencedTableName: 'user',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['webhookId'],
            referencedTableName: 'webhook',
            referencedColumnNames: ['id'],
            onDelete: 'SET NULL',
          },
        ],
      }),
    );
    await queryRunner.createIndex(
      'endpoint',
      new TableIndex({
        name: 'IDX_endpoint_user_prefix',
        columnNames: ['userId', 'prefix'],
        isUnique: true,
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'endpoint_skill',
        columns: [
          { name: 'endpointId', type: 'uuid', isPrimary: true },
          { name: 'skillId', type: 'uuid', isPrimary: true },
        ],
        foreignKeys: [
          {
            columnNames: ['endpointId'],
            referencedTableName: 'endpoint',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['skillId'],
            referencedTableName: 'skill',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'email',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          { name: 'endpointId', type: 'uuid' },
          { name: 'messageId', type: 'varchar', isNullable: true },
          { name: 'fromAddr', type: 'varchar' },
          { name: 'toAddr', type: 'varchar' },
          { name: 'subject', type: 'varchar', default: "''" },
          { name: 'text', type: 'text', default: "''" },
          { name: 'html', type: 'text', isNullable: true },
          { name: 'attachments', type: 'text', default: "'[]'" },
          { name: 'headers', type: 'text', default: "'{}'" },
          {
            name: 'receivedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['endpointId'],
            referencedTableName: 'endpoint',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );
    await queryRunner.createIndex(
      'email',
      new TableIndex({
        name: 'IDX_email_endpointId',
        columnNames: ['endpointId'],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'extraction',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          { name: 'emailId', type: 'uuid' },
          { name: 'skillId', type: 'uuid' },
          { name: 'status', type: 'varchar', default: "'pending'" },
          { name: 'output', type: 'text', isNullable: true },
          { name: 'model', type: 'varchar', isNullable: true },
          { name: 'tokensIn', type: 'integer', isNullable: true },
          { name: 'tokensOut', type: 'integer', isNullable: true },
          { name: 'costCents', type: 'integer', isNullable: true },
          { name: 'durationMs', type: 'integer', isNullable: true },
          { name: 'error', type: 'text', isNullable: true },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['emailId'],
            referencedTableName: 'email',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['skillId'],
            referencedTableName: 'skill',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );
    await queryRunner.createIndex(
      'extraction',
      new TableIndex({
        name: 'IDX_extraction_emailId',
        columnNames: ['emailId'],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'delivery',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          { name: 'extractionId', type: 'uuid' },
          { name: 'webhookId', type: 'uuid' },
          { name: 'attempt', type: 'integer', default: 0 },
          { name: 'status', type: 'varchar', default: "'pending'" },
          { name: 'statusCode', type: 'integer', isNullable: true },
          { name: 'responseBody', type: 'text', isNullable: true },
          { name: 'sentAt', type: 'datetime', isNullable: true },
          { name: 'nextRetryAt', type: 'datetime', isNullable: true },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['extractionId'],
            referencedTableName: 'extraction',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['webhookId'],
            referencedTableName: 'webhook',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );
    await queryRunner.createIndex(
      'delivery',
      new TableIndex({
        name: 'IDX_delivery_webhookId',
        columnNames: ['webhookId'],
      }),
    );
    await queryRunner.createIndex(
      'delivery',
      new TableIndex({
        name: 'IDX_delivery_extractionId',
        columnNames: ['extractionId'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('delivery');
    await queryRunner.dropTable('extraction');
    await queryRunner.dropTable('email');
    await queryRunner.dropTable('endpoint_skill');
    await queryRunner.dropTable('endpoint');
    await queryRunner.dropTable('webhook');
    await queryRunner.dropTable('skill');
    await queryRunner.dropTable('user');
  }
}
