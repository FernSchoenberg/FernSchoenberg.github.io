# Third-party notices

## Nyx watchlist data

The starter rules in `data/signatures.csv` are selected and adapted from the watchlist maintained in [jonathantrapp/nyx](https://github.com/jonathantrapp/nyx), principally `watchlist/signatures.csv` and its accompanying documentation.

Copyright (c) 2026 jonathantrapp

MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

The upstream catalog describes its entries as unverified unless supported by field and control observations. Minus Twenty preserves that caution; see [the detection model](docs/detection-model.md).

## Nyx code and screen layout

`tools/build_camera_map.py` is copied from Nyx, and the screen layout follows it. Both are under the MIT license above, Copyright (c) 2026 jonathantrapp.

## Camera positions

Camera map data is © OpenStreetMap contributors, available under the Open Database License (ODbL). A snapshot built from it is stored in `web/app/cameras.bin` for the phone page.

The phone page (`web/app`) loads Leaflet (BSD-2-Clause) and fetches map tiles from OpenStreetMap and camera positions from the public Overpass API.

## Police aircraft

`web/app/police-aircraft.json` is built from [plane-alert-db](https://github.com/sdr-enthusiasts/plane-alert-db) by SDR-Enthusiasts and contributors, under the Open Database License (ODbL). On Netlify, live positions come from [adsb.fi](https://adsb.fi) open data, for personal, non-commercial use. Elsewhere they come from [adsb.lol](https://adsb.lol) (ODbL) through the proxy.cors.dev relay.
