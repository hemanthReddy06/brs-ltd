type Address = {
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  postcode: string;
};

function joinedPostcode(postcode: string): string {
  return postcode.trim().replace(/\s+/g, '\u00A0');
}

export function formatAddress(profile: Address): string {
  return [
    profile.addressLine1,
    profile.addressLine2,
    `${profile.city} ${joinedPostcode(profile.postcode)}`,
  ]
    .filter((part): part is string => part !== null && part.trim().length > 0)
    .join(', ');
}
