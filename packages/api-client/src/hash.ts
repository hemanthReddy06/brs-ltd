export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/** Demo stand-in. Production must use a memory-hard password hash. */
export async function hashPassword(password: string): Promise<string> {
  return `demo-sha256:${await sha256(`brs-connect-demo:${password}`)}`;
}

export function createId(): string {
  return crypto.randomUUID();
}

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createPublicReference(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let code = '';
  for (const byte of bytes) {
    code += REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length] ?? '2';
  }
  return `BRS-${code}`;
}
