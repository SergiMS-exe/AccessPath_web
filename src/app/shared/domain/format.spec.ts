import { formatPhotoSize } from './format';

describe('formatPhotoSize', () => {
  it('formatea bytes, KB y MB de forma legible', () => {
    expect(formatPhotoSize(512)).toBe('512 B');
    expect(formatPhotoSize(2048)).toBe('2 KB');
    expect(formatPhotoSize(1024 * 1024)).toBe('1 MB');
    expect(formatPhotoSize(1536 * 1024)).toBe('1,5 MB');
  });
});
