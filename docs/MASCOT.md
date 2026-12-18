# Conny the fox

Conny reacts to the learner's answers. The code is done; the art is a drop-in.

## Adding art

Put one image per emotion in `public/mascot/`:

```
public/mascot/conny-idle.svg
public/mascot/conny-happy.svg
public/mascot/conny-oops.png      ← svg, png or webp all work
...
```

Square images (transparent background) work best. Missing images show a labelled placeholder, so you can add them one at a time. Open `#/mascot` in the running site to see every emotion and which ones still need art.

## Emotions

Defined in `src/mascot/emotions.ts` (each has a brief for the artist):
idle, happy, excited, proud, celebrate, thinking, curious, surprised, determined, wink, love, oops, sad, worried, sleepy.

## How Conny reacts

`src/mascot/reactions.ts` maps the lesson session to an emotion:

| Moment                              | Emotion                                      |
|-------------------------------------|----------------------------------------------|
| First question / question           | idle / thinking (determined after a mistake) |
| Teaching card                       | curious                                      |
| Right answer                        | happy → excited (3 in a row) → proud (5)     |
| Wrong answer                        | oops → sad (2 in a row) → worried (3)        |
| Lesson done, 100% / 70%+ / 40%+ / less | celebrate / proud / determined / sad      |
| Home, no streak                     | sleepy                                       |

What Conny *says* lives in `src/mascot/lines.ts`.

## Adding an emotion

1. Add its name to `EMOTIONS` and an entry in `EMOTION_INFO` (`src/mascot/emotions.ts`).
2. Add lines in `src/mascot/lines.ts`.
3. Use it in `reactions.ts` if it should trigger automatically.
4. Drop `conny-<name>.svg` in `public/mascot/`.
