Commissioner by Kostas Bartsokas, SIL Open Font License 1.1 (from @fontsource-variable/commissioner).

Cut down with fonttools to cut the download from 87 KB to 26 KB:

    fonttools varLib.instancer commissioner-latin-flar-normal.woff2 wght=300:600 -o latin.ttf
    pyftsubset latin.ttf --unicodes="U+20-7E,U+A0,U+A9,U+B7,U+D7,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026" --layout-features='kern,liga,lnum,tnum,pnum' --flavor=woff2 --output-file=commissioner-latin.woff2

The naira sign is U+20A6, cut the same way from commissioner-latin-ext-flar-normal.woff2.
