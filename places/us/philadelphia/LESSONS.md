# What we learned in Philadelphia

- **57,923 small houses are still missing.** This is the only map whose squares load as the camera moves, and it may have at most 66 of them. It has 62 without these houses, so `npm run houses` leaves it as it is. Joined into 24,544 blocks they need 96 squares. Larger squares would make room: with `STREAM_MOST` in `engine/squares.ts` at 40,000 instead of 30,000 it comes to 65. That changes how the city loads, so it needs a speed test of its own.
