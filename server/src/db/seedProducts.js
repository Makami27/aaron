// The twelve watches the shop opens with. Prices are in kobo.
const NAIRA = 100;

function watch(slug, name, description, priceNaira, stock, caseMetal, caseSizeMm, strap, ground) {
  return {
    slug,
    name,
    description,
    priceKobo: priceNaira * NAIRA,
    stock,
    caseMetal,
    caseSizeMm,
    strap,
    groundColor: ground,
    imageFront: `/images/${slug}-front.webp`,
    imageSide: `/images/${slug}-side.webp`,
    imageStone: `/images/${slug}-stone.webp`,
    isActive: true,
  };
}

// prettier-ignore
export const seedProducts = [
  watch('lapis-lazuli', 'Lapis lazuli', 'Deep blue with flecks of pyrite that look like a clear night. No two slabs carry the same stars.', 485000, 6, 'steel', 40, 'Navy calf leather', '#1d2f6f'),
  watch('malachite', 'Malachite', 'Green bands laid down one thin layer at a time, then cut across so the rings show.', 620000, 4, 'gold', 40, 'Forest calf leather', '#0b4a38'),
  watch('carnelian', 'Carnelian', 'A warm, translucent orange-red. Hold it to a window and the dial glows at the edge.', 540000, 5, 'gold', 36, 'Rust calf leather', '#8f2c10'),
  watch('onyx', 'Onyx', 'Black, with one white band crossing the dial below the hands. The band is never in the same place twice.', 450000, 8, 'steel', 40, 'Black calf leather', '#26282f'),
  watch('amethyst', 'Amethyst', 'Purple quartz, darker where the crystal grew slowly. It shifts towards red in evening light.', 470000, 5, 'steel', 36, 'Plum calf leather', '#3f2266'),
  watch('tigers-eye', 'Tiger’s eye', 'Silky brown and gold. A bright line slides across the dial when you turn your wrist.', 560000, 3, 'gold', 40, 'Chestnut calf leather', '#6a3f12'),
  watch('turquoise', 'Turquoise', 'Blue-green, crossed by fine brown lines left from the rock it formed in.', 495000, 4, 'steel', 36, 'Walnut calf leather', '#0f6f6a'),
  watch('red-jasper', 'Red jasper', 'Iron-rich and opaque, the red of laterite soil, with dark seams running through.', 430000, 7, 'steel', 40, 'Oxblood calf leather', '#6b1f1a'),
  watch('lace-agate', 'Lace agate', 'Pale blue and white bands as fine as thread, waving across the whole dial.', 460000, 5, 'steel', 36, 'Sky calf leather', '#c9d9e8'),
  watch('rhodonite', 'Rhodonite', 'Rose pink broken by black veins. The boldest dial we make.', 525000, 2, 'gold', 36, 'Wine calf leather', '#8c3f57'),
  watch('moss-agate', 'Moss agate', 'Milky stone with green growths inside that look like a landscape. Nothing in it was ever alive.', 575000, 1, 'gold', 36, 'Moss calf leather', '#d5ddcd'),
  watch('howlite', 'Howlite', 'Chalk white, with grey lines as thin as pencil. The quietest of the twelve.', 420000, 0, 'steel', 40, 'Grey calf leather', '#dfe1e4'),
];
