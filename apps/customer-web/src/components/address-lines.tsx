export function AddressLines({
  profile,
  className,
}: {
  profile: {
    name?: string;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postcode: string;
  };
  className?: string;
}) {
  return (
    <span className={className}>
      {profile.name ? <span className="block">{profile.name}</span> : null}
      <span className="block">{profile.addressLine1}</span>
      {profile.addressLine2 ? (
        <span className="block">{profile.addressLine2}</span>
      ) : null}
      <span className="block">
        {profile.city}{' '}
        <span className="whitespace-nowrap">{profile.postcode}</span>
      </span>
    </span>
  );
}
