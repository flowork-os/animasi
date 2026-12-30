import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  NEON_BRAND_DOMAIN,
  NEON_CTA_HEADLINE,
  PROTECTED_BRANDING_PLANK_KEYS,
  isProtectedBrandingPlank,
} from './neon/layout.ts';

describe('branding neon planks protection', () => {
  it('protects both domain and cta branding planks', () => {
    assert.equal(NEON_BRAND_DOMAIN, 'floworkos.com');
    assert.ok(NEON_CTA_HEADLINE.length > 0);
    assert.equal(PROTECTED_BRANDING_PLANK_KEYS.has('domain'), true);
    assert.equal(PROTECTED_BRANDING_PLANK_KEYS.has('cta'), true);
    assert.equal(isProtectedBrandingPlank('domain'), true);
    assert.equal(isProtectedBrandingPlank('cta'), true);
  });

  it('does not flag unrelated props as protected branding planks', () => {
    assert.equal(isProtectedBrandingPlank('counting_tower'), false);
    assert.equal(isProtectedBrandingPlank('birthday_cake'), false);
    assert.equal(isProtectedBrandingPlank('ad_billboard'), false);
  });
});
