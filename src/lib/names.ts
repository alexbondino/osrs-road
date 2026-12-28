// display_name solo difiere del username si hay alguna cuenta RS verificada
export function isVerified(profile: {
  username: string;
  display_name: string;
  rsn_verified_at: string | null;
}) {
  return (
    profile.rsn_verified_at !== null ||
    profile.display_name !== profile.username
  );
}

// Mayúscula inicial en cada palabra; el resto queda como se escribió
export function formatName(name: string) {
  return name.replace(
    /(^|[ _-])([a-z])/g,
    (_, separator: string, letter: string) => separator + letter.toUpperCase()
  );
}
