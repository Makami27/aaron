// Turns stored values into text for people.
const KOBO_PER_NAIRA = 100;

const nairaFormat = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' });

export const formatPrice = (kobo) => `₦${nairaFormat.format(kobo / KOBO_PER_NAIRA)}`;
export const formatDate = (isoDate) => dateFormat.format(new Date(isoDate));

// Decides whether white or dark text is readable on a background colour.
export function isDarkColor(hexColor) {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    parseInt(hexColor.slice(start, start + 2), 16),
  );
  const brightness = (red * 299 + green * 587 + blue * 114) / 1000;
  return brightness < 150;
}

export const groundStyle = (hexColor) => ({
  backgroundColor: hexColor,
  color: isDarkColor(hexColor) ? '#ffffff' : 'var(--ink)',
});
