import { describe, it, expect } from 'vitest';
import LZString from 'lz-string';
import { encodeRosterToUrl, decodeRosterFromUrl } from '../urlSerializer';
import { TRAINEES } from '../../data/trainees';

describe('URL Serializer', () => {
  it('encodes and decodes a roster correctly', () => {
    const slots = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: i < 3 ? TRAINEES[i] : null,
    }));

    const encoded = encodeRosterToUrl(slots, 'tiered', 'aOnly', 15, 'raw');
    expect(typeof encoded).toBe('string');
    expect(encoded.length).toBeGreaterThan(0);

    const decoded = decodeRosterFromUrl(encoded, TRAINEES);
    expect(decoded).not.toBeNull();
    expect(decoded.weightMode).toBe('tiered');
    expect(decoded.filterMode).toBe('aOnly');
    expect(decoded.analysisScope).toBe(15);
    expect(decoded.distributionBasis).toBe('raw');
    expect(decoded.trainees.length).toBe(50);
    expect(decoded.trainees[0]?.id).toBe(TRAINEES[0].id);
    expect(decoded.trainees[1]?.id).toBe(TRAINEES[1].id);
    expect(decoded.trainees[2]?.id).toBe(TRAINEES[2].id);
    expect(decoded.trainees[3]).toBeNull();
  });

  it('aliases legacy V1 Matikane slugs in JSON URL payloads and defaults scope/basis cleanly', () => {
    const legacyPayload = JSON.stringify({
      ids: ['matikane-tannhauser', 'matikane-fukukitaru', 'special-week'],
      w: 'linear',
      f: 'acViable',
    });
    const compressed = LZString.compressToEncodedURIComponent(legacyPayload);
    const decoded = decodeRosterFromUrl(compressed, TRAINEES);

    expect(decoded.trainees[0]?.id).toBe('matikanetannhauser');
    expect(decoded.trainees[1]?.id).toBe('matikanefukukitaru');
    expect(decoded.trainees[2]?.id).toBe('special-week');
    expect(decoded.weightMode).toBe('linear');
    expect(decoded.filterMode).toBe('acViable');
    expect(decoded.analysisScope).toBe(50);
    expect(decoded.distributionBasis).toBe('equalized');
  });

  it('aliases legacy V1 Matikane slugs in legacy CSV URL payloads', () => {
    const compressed = LZString.compressToEncodedURIComponent(
      'matikane-tannhauser,matikane-fukukitaru'
    );
    const decoded = decodeRosterFromUrl(compressed, TRAINEES);

    expect(decoded.trainees[0]?.id).toBe('matikanetannhauser');
    expect(decoded.trainees[1]?.id).toBe('matikanefukukitaru');
  });

  it('handles invalid or empty serialized string gracefully', () => {
    const emptyResult = decodeRosterFromUrl('', TRAINEES);
    expect(emptyResult.trainees).toEqual([]);

    const invalidResult = decodeRosterFromUrl('invalid-compressed-data!!!', TRAINEES);
    expect(invalidResult.trainees).toEqual([]);
  });
});
