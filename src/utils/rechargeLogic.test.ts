import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCheckoutSummary,
  calculateCommission,
  computeAdminKpis,
  detectOperatorAndCircle,
  filterPlans,
  validateRechargeInput,
} from './rechargeLogic';
import { INITIAL_PLANS, INITIAL_RETAILERS, INITIAL_TRANSACTIONS } from '../data/seed';

test('calculateCommission computes exact two-decimal retailer margin', () => {
  assert.equal(calculateCommission(349, 2.5), 8.73);
  assert.equal(calculateCommission(1000, 3.2), 32);
  assert.equal(calculateCommission(0, 2.5), 0);
  assert.equal(calculateCommission(500, -1), 0);
});

test('calculateCheckoutSummary computes net payable and balance sufficiency', () => {
  const ok = calculateCheckoutSummary(349, 2.5, 500);
  assert.equal(ok.commissionAmount, 8.73);
  assert.equal(ok.netPayable, 340.27);
  assert.equal(ok.sufficientBalance, true);
  assert.equal(ok.remainingBalance, 159.73);

  const insufficient = calculateCheckoutSummary(1000, 2.0, 500);
  assert.equal(insufficient.netPayable, 980);
  assert.equal(insufficient.sufficientBalance, false);
});

test('detectOperatorAndCircle identifies mobile, DTH, and FASTag operators', () => {
  const jio = detectOperatorAndCircle('prepaid', '9820411820');
  assert.equal(jio.operatorId, 'jio');
  assert.equal(jio.detected, true);

  const airtel = detectOperatorAndCircle('prepaid', '9845102938');
  assert.equal(airtel.operatorId, 'airtel');
  assert.equal(airtel.circle, 'Karnataka');

  const tata = detectOperatorAndCircle('dth', '1048293012');
  assert.equal(tata.operatorId, 'tataplay');

  const fastag = detectOperatorAndCircle('fastag', 'MH12AB4829');
  assert.equal(fastag.operatorId, 'hdfc_fastag');
});

test('validateRechargeInput rejects invalid inputs and accepts valid formats', () => {
  assert.equal(validateRechargeInput('prepaid', '9820411820').valid, true);
  assert.equal(validateRechargeInput('prepaid', '12345').valid, false);
  assert.equal(validateRechargeInput('prepaid', '5820411820').valid, false);

  assert.equal(validateRechargeInput('dth', '1048293012').valid, true);
  assert.equal(validateRechargeInput('dth', '1234').valid, false);

  assert.equal(validateRechargeInput('fastag', 'MH12AB4829').valid, true);
  assert.equal(validateRechargeInput('fastag', 'INVALID').valid, false);
});

test('filterPlans returns plans matching operator, category, and search query', () => {
  const jio5g = filterPlans(INITIAL_PLANS, 'prepaid', 'jio', 'Unlimited 5G');
  assert.ok(jio5g.length >= 2);
  assert.ok(jio5g.every((p) => p.operatorId === 'jio' && p.category === 'Unlimited 5G'));

  const searched = filterPlans(INITIAL_PLANS, 'prepaid', 'jio', 'All', 'hotstar');
  assert.ok(searched.length >= 1);
});

test('computeAdminKpis aggregates success volume, commission paid, and status counts', () => {
  const kpis = computeAdminKpis(INITIAL_TRANSACTIONS, INITIAL_RETAILERS);
  assert.equal(kpis.totalRetailers, 4);
  assert.equal(kpis.activeRetailers, 3);
  assert.equal(kpis.successCount, 4);
  assert.equal(kpis.pendingCount, 1);
  assert.equal(kpis.failedCount, 1);
  assert.equal(kpis.totalVolume, 2247);
});
