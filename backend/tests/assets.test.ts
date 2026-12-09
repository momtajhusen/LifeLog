import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  clearCollections,
  getApp,
  registerAndLogin,
  startTestDb,
  stopTestDb,
} from './helpers.js';

describe('asset types and assets', () => {
  let accessToken: string;
  let landTypeId: string;
  let vehicleTypeId: string;

  beforeAll(async () => {
    await startTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    await clearCollections();
    const { res } = await registerAndLogin();
    accessToken = res.body.data.accessToken;

    const types = await request(getApp())
      .get('/api/v1/asset-types')
      .set('Authorization', `Bearer ${accessToken}`);
    landTypeId = types.body.data.assetTypes.find((t: { key: string }) => t.key === 'land_property')._id;
    vehicleTypeId = types.body.data.assetTypes.find(
      (t: { key: string }) => t.key === 'vehicle',
    )._id;
  });

  it('seeds the six system asset types (no identity — papers attach per asset)', async () => {
    const res = await request(getApp())
      .get('/api/v1/asset-types')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.assetTypes).toHaveLength(6);
    const keys = res.body.data.assetTypes.map((t: { key: string }) => t.key).sort();
    expect(keys).toEqual([
      'gold_silver',
      'insurance',
      'investment',
      'land_property',
      'other',
      'vehicle',
    ]);
  });

  it('creates a land asset with custom values', async () => {
    const res = await request(getApp())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Ancestral plot — Bhaktapur',
        typeId: landTypeId,
        owners: [{ name: 'Family Owner', sharePercent: 100 }],
        costPaisa: 5_000_000_00,
        currentValuePaisa: 12_000_000_00,
        tags: ['ancestral', 'bhaktapur'],
        customValues: {
          lalpurja_no: 'LP-12345',
          district: 'Bhaktapur',
          ward: 5,
          area_sqm: 508.72,
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.asset.typeKey).toBe('land_property');
    expect(res.body.data.asset.customValues.lalpurja_no).toBe('LP-12345');
    expect(res.body.data.asset.currentValuePaisa).toBe(12_000_000_00);
  });

  it('rejects custom values that fail AssetType validation', async () => {
    const res = await request(getApp())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Bad land',
        typeId: landTypeId,
        customValues: {
          // missing required lalpurja_no + district
          ward: 1,
        },
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CUSTOM_VALUES');
  });

  it('encrypts sensitive vehicle fields at rest and decrypts on read', async () => {
    const create = await request(getApp())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Bike — Owner',
        typeId: vehicleTypeId,
        customValues: {
          registration_no: 'Ba 1 Pa 1234',
          engine_no: 'ENG-SECRET-991',
          chassis_no: 'CHS-SECRET-441',
        },
      });
    expect(create.status).toBe(201);
    expect(create.body.data.asset.customValues.engine_no).toBe('ENG-SECRET-991');

    // Direct DB check: stored value must not be plaintext
    const { Asset } = await import('../src/models/Asset.js');
    const raw = await Asset.findById(create.body.data.asset._id).lean();
    expect(raw?.customValues?.engine_no).toBeTruthy();
    expect(raw?.customValues?.engine_no).not.toBe('ENG-SECRET-991');
  });

  it('filters assets by type, tag and status', async () => {
    await request(getApp())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Plot A',
        typeId: landTypeId,
        tags: ['ancestral'],
        status: 'active',
        customValues: { lalpurja_no: 'A1', district: 'Kathmandu' },
      });
    await request(getApp())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Old scooter',
        typeId: vehicleTypeId,
        tags: ['travel'],
        status: 'archived',
        customValues: { registration_no: 'Ba 9 Pa 9999' },
      });

    const byType = await request(getApp())
      .get('/api/v1/assets?typeKey=land_property')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(byType.body.data.assets).toHaveLength(1);
    expect(byType.body.data.assets[0].name).toBe('Plot A');

    const byTag = await request(getApp())
      .get('/api/v1/assets?tag=travel')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(byTag.body.data.assets).toHaveLength(1);

    const byStatus = await request(getApp())
      .get('/api/v1/assets?status=archived')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(byStatus.body.data.assets).toHaveLength(1);
  });

  it('creates a custom asset type and uses it', async () => {
    const typeRes = await request(getApp())
      .post('/api/v1/asset-types')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        key: 'livestock',
        name: 'Livestock',
        fields: [
          { key: 'species', label: 'Species', type: 'text', required: true },
          { key: 'count', label: 'Count', type: 'number', required: true },
        ],
      });
    expect(typeRes.status).toBe(201);

    const assetRes = await request(getApp())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Goats — Village',
        typeId: typeRes.body.data.assetType._id,
        customValues: { species: 'Goat', count: 12 },
      });
    expect(assetRes.status).toBe(201);
    expect(assetRes.body.data.asset.typeKey).toBe('livestock');
  });

  it('rejects deleting a system asset type', async () => {
    const res = await request(getApp())
      .delete(`/api/v1/asset-types/${landTypeId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SYSTEM_TYPE');
  });

  it('requires auth for asset routes', async () => {
    const res = await request(getApp()).get('/api/v1/assets');
    expect(res.status).toBe(401);
  });
});
