# Copies every picture under raw/ to blind/<random>.jpg and writes key.json {blind: original}, then batches of 20.
import os, json, random, shutil, glob
random.seed(7)
pics = sorted(glob.glob("raw/**/*.jpg", recursive=True))
os.makedirs("blind", exist_ok=True)
names = random.sample(range(10**6), len(pics)); key = {}
for p, n in zip(pics, names):
    b = f"p{n:06d}.jpg"; shutil.copy(p, f"blind/{b}"); key[b] = os.path.relpath(p, "raw")
json.dump(key, open("key.json", "w"), indent=1)
order = sorted(key); random.shuffle(order)
json.dump([order[i:i+20] for i in range(0, len(order), 20)], open("batches.json", "w"))
print(len(pics), "pictures,", -(-len(order)//20), "batches")
