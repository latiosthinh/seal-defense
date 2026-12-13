# Seal detector model

`seal-yolox-nano.onnx` is the YOLOX-Nano hand seal detector from
[NARUTO-HandSignDetection](https://github.com/Kazuhito00/NARUTO-HandSignDetection)
by Kazuhito Takahashi, copied unchanged (SHA-256
`8a12da84bdf35fa68f11a53aca1e775f49c8545995a21e54b5a32be2d19d9901`).

- Input: `images`, 1 x 3 x 416 x 416, BGR, 0 to 255, the frame scaled to fit
  and placed at the top left on grey 114.
- Output: `output`, 1 x 3549 x 21: box (4), objectness, then 16 class scores.
- Classes 0 to 11 are the twelve seals in chart order (Rat, Ox, Tiger, Hare,
  Dragon, Snake, Horse, Ram, Monkey, Bird, Dog, Boar), 12 is hands clapped
  together (Gassho), 13 unknown and 14 Mizunoe.

The author trained it on about 10,000 photos and notes that Rat and Boar
can be confused, and that some backgrounds and clothes cause misses.
`www/js/seal/seal-core.js` decodes the output; `www/js/seal/seal-detector.js` runs it.

## License

MIT License

Copyright (c) 2020 KazuhitoTakahashi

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
