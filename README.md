# Plopp

A small browser game in clay. You are a lump of clay falling down a well, and a rolling pin is coming after you.

![Plopp falling down a well with pastel clay walls](docs/plopp.jpg)

You spit bits of yourself downwards. That slows your fall and squashes what is below, but **you are your own ammunition**: every blob makes you smaller, and a small Plopp cannot take a hit. Crumbs make you bigger again. Half of the blobs you spit stay where they land, so you can pick yourself up.

| | Keyboard | Phone |
| --- | --- | --- |
| Steer | `←` `→` or `A` `D` | left thumb |
| Jump, and spit in the air | `Space` | red button |
| Pause, sound | `P`, `M` | buttons at the top |

Round and soft can be landed on. Purple and prickly cannot: spit at it.

## Run it

There is no build step. The page needs a web server, because it uses JavaScript modules:

```sh
git clone https://github.com/ndr3svt/plopp
cd plopp
npm start        # http://localhost:8080, needs python3
npm test         # the rules, needs Node 20 or newer
```

Add `?demo` to the address to watch it play itself, or `?seed=5` for the same well every time.

## Put it online

[gamehunt-publish](https://github.com/ndr3svt/gamehunt-publish) gives it an address of its own for 24 hours, without an account:

```sh
curl -fsSL https://gamehunt.ch/publish.sh | bash -s -- ./game
```

## How it is made

- `game/js/logic.js`: the rules, without graphics. The same seed gives the same well.
- `game/js/scene.js`: the clay. Every shape is sculpted in code when the page loads, there are no models or pictures.
- `game/js/sound.js`: the sounds, made with the Web Audio API.
- `game/js/main.js`: the page, keys and thumbs.

The moves are smooth, and the clay's surface changes 12 times a second, as if somebody had touched it between two photographs.

## Thanks

The clay is [claymation](https://github.com/fournarin/claymation) 1.9.0 by Narinthon Yangngam, drawn with [three.js](https://threejs.org) 0.162.0. Copies of both are in `game/clay` and `game/vendor`, unchanged, each with its MIT licence.

## License

[MIT](LICENSE)
