Commissioner by Kostas Bartsokas, SIL Open Font License 1.1 (from @fontsource-variable/commissioner).
Cut down with fonttools (`pip install fonttools brotli skia-pathops`), run in
`tools/node_modules/@fontsource-variable/commissioner/files`.

DOM text, variable wght 200-600 and FLAR 0-100 (STORYBOARD.md §1.6):

    fonttools varLib.instancer commissioner-latin-flar-normal.woff2 wght=200:600 -o latin.ttf
    pyftsubset latin.ttf --unicodes="U+20-7E,U+A0,U+A9,U+B7,U+D7,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026" --layout-features='kern,liga,lnum,tnum,pnum' --flavor=woff2 --output-file=commissioner-latin.woff2

The naira sign is U+20A6, cut the same way from commissioner-latin-ext-flar-normal.woff2.

3D display type (troika renders one static instance, can't read woff2, and draws glitches where
contours overlap, so: static, overlaps removed, woff):

    fonttools varLib.instancer commissioner-latin-flar-normal.woff2 wght=200 FLAR=100 --remove-overlaps -o display.ttf
    pyftsubset display.ttf --unicodes="U+20,U+27,U+2C-2E,U+30-39,U+41-5A,U+B7" --layout-features='kern' --flavor=woff --output-file=commissioner-display-200.woff
