// The third round of the Jev test: the items of the checklist that passed, on whole pull requests. docs/jev-test.md explains it, and jev-test.mjs starts it.
// It reads code from git as text and never runs it, asks GitHub only for public descriptions, posts nothing, and changes no review.
import { ask, CODE, git, parts, TEST } from "./jev-test.mjs";
import { CHECKS, NO, testedOf, YES } from "./jev-round-two.mjs";

/** 93 merged pull requests that Claude's review had read, drawn at random from #1000 on, as [number, last commit, where it started]. */
export const DRAWN = [
  [1006, "68ac9c015e0e951781cd1a00cf8a9edc2ece768b", "59a427a5931128e7a11781ad721991d0dda000c7"],
  [1008, "0fe2dce7f2bd903a4276e4127067c9b87ca03ff0", "a91cbd75d5d7ea9957fc17fd0574232a3f40edc7"],
  [1009, "83560a9ff318a6379cd3cf89ce6b0f8dc96ab6c9", "0ce3cf4cfa47270de6796ab96e140a35a37514b7"],
  [1010, "e335e4ece3107438d2608a2b654a0bb8e693ed3c", "8d33ec22ac43e9fdcff03111808d4b0f24e3c1c3"],
  [1012, "294c1c761f2f2185812fa61876e9992ef978196f", "a91cbd75d5d7ea9957fc17fd0574232a3f40edc7"],
  [1021, "a2f525ff56bb58389d403406c43975a1d1ba664d", "a54dac28cbf595f96d40b9174992e76d11a80f0e"],
  [1022, "71f7cdd75334d72ae9b048c2d9a45e55ff0de702", "05270db3f0b87ddacda579a655ebe69bd7fef72b"],
  [1025, "d4fe7efa6466d5d852a4db8475f3c8dea1385bfa", "7a31a65afc33d73794fa005637899d65b0954d34"],
  [1034, "0ddad5ca6259b8a6b12fb6163fa350a4f371b0c8", "0ce3cf4cfa47270de6796ab96e140a35a37514b7"],
  [1048, "96a985f6898423e916c4f622a1f34134a6e0e399", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"],
  [1049, "373535d6313b420f6ec91d3c2eec7009d1f176eb", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"],
  [1051, "5769168bd51796339c4af94fb15931b156080d3d", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"],
  [1053, "81e38a2da6ee203cf937395377dd6dea961e12e2", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"],
  [1055, "4318e4fabf17a185991c5ca5defface873c3ff8b", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"],
  [1057, "9fb4ca619c796695b0bda9fa1f75df3bae1fb8be", "bf0666edc638b2a13f414b02724d6497f20a918d"],
  [1059, "dd29b27850c47f40dac2d3057935c0d7f87f8cf2", "a09366b323c648199b6319259463f6dcd00c46cf"],
  [1066, "3e98b626adb810ddf8ce5180016a4bcb4bae3108", "2792b7ac19902c11d99d29b2ba86b97b46219a63"],
  [1067, "665216fb01f0e530df8410b895ddc2ba0912807a", "bf0666edc638b2a13f414b02724d6497f20a918d"],
  [1077, "53b39857e021248641095fbdd401cc67abc2569a", "05270db3f0b87ddacda579a655ebe69bd7fef72b"],
  [1085, "5f1fc283dee2ecc20ea349e5c04e6575fe59393e", "a09366b323c648199b6319259463f6dcd00c46cf"],
  [1089, "b2aac47d336f48dff46c6ea789e90bf50d63c999", "1d0cf7f4f071a7f6effaab56358a825d3e5ada01"],
  [1110, "fd917781fb31266e77f17b1fec06499d3382469c", "4263bfc1636d57c38e1fd30efb175a765d2ccfd4"],
  [1114, "e84cd707c88d8faf80b11327fedd908e3228d6f4", "09cee3876760bfcefaff3ea0ba73d074bcbfe226"],
  [1125, "b5ff92b9291c5dcd875773df06a488ace2db9b1b", "360996d2309335cd2cdf0bed2289eaf18416453f"],
  [1126, "23342c3927b3bf5e6b29f992e7e2b5197656a180", "03e9831a32398aaaa83413811cf4e1dd83fdfef3"],
  [1129, "6924cf2048fe69e16911b1a7c601cd377196b0fb", "4b3367b8afd8dc2657ff2437fbbc9208ed7edae3"],
  [1135, "562d70308860069ef3ac7e9f228f187516fdaaeb", "4015fac7a7687093050a32c6bc15e21731fa92b1"],
  [1148, "f7414efc63d95ddfdaf462693433604c22cd4093", "bad18aa1cd2521a63b536ffde3ffd41bc9c5db7c"],
  [1149, "5a9799a7ff49e6c17fa900bfa0eb986ac21a85ea", "a3beb8d0878485a58d5f776d93d6e1401c9b96b1"],
  [1151, "3614eb0f2233a63949c5b304ae7d4356712f72b4", "23314222e3b7610692abe3666ac7f2129cb94dc2"],
  [1152, "94dc3649f80c5671aeb41b21ca0f3b36111074e6", "0d8700e532b1121cefca485847235c32b0360e24"],
  [1157, "16947c6fcf07d2e0dff5343396c22fceed47c15f", "23314222e3b7610692abe3666ac7f2129cb94dc2"],
  [1158, "d0114424e9e4c1b44b4cc5630f4449940fa7f620", "86ec2eab369b9decff307239a00fd3dd335a8f96"],
  [1160, "5c66523e3ffda028e4587468ca0ee34a694bd798", "c59b89298c351225bf81b81419299828d78bca68"],
  [1176, "38101abb3cb24d1b2d66886ee82929745465533c", "4b3367b8afd8dc2657ff2437fbbc9208ed7edae3"],
  [1180, "d114c6baa716f1434797726f1a6ee3350e57457e", "4b3367b8afd8dc2657ff2437fbbc9208ed7edae3"],
  [1181, "ae75f34b37508e4d4c0efe6efe027930200ab401", "5cece905da1d1b3ed283d5f532d65a611ee23c19"],
  [1184, "bed1ec8c78ec66a2d923db609bf61b064d9fa0c1", "19119f5df7d6a55173a8aa397644bba5e663e6c3"],
  [1186, "74158d5e2424a0d7d19d5c6aedcbc2783d264872", "4263bfc1636d57c38e1fd30efb175a765d2ccfd4"],
  [1209, "b82fb181ce71e9dc66f097eb394e7cfc30b3281d", "c7c1d82e591c01d8e56fdba58df1d88b6a271cdd"],
  [1214, "01b4eb24d9cf287db9f9a7c4c8b321a71a9dc52b", "9f3bba833e30e356542d1973680ccb5e726a952e"],
  [1216, "14cdc21531f24f60e385743d269960986c508099", "a76a30fd4db2670e23f2e6747479ad68f98f9b76"],
  [1224, "8acafab79b0935bc9721e696407d91b1d1485a75", "8423b5eede086365bf0782486a5934eafe54934b"],
  [1225, "8b11d5f52993b126db9af1f8f85d6fa2b65a1d85", "7b0276a689743625b59d2ec415154e31911ed877"],
  [1232, "2a67076fcca0bfe96f99a866bd5ee9a46f86a3d3", "9f3bba833e30e356542d1973680ccb5e726a952e"],
  [1233, "0ab1f629d6ef1f6a356f212a74ffdbaf76bb1729", "376d5a36051af1418dcdef2429474be58e5d4fa9"],
  [1241, "cbd2b0cbfdf5249a52e0a233f1059c1e42fd0cb6", "9f3bba833e30e356542d1973680ccb5e726a952e"],
  [1244, "490d6bc06a6955ce795e7aac4d9425eb41a2dbb3", "2e8c2c9aa599e3a1d2958c616d86f115af7de1f5"],
  [1254, "26f872225dee11361ee7601f84a0d94a21b02004", "145d4691994e1230d36629960825926c5ed41200"],
  [1262, "ffb00554d8ce8de5f82385adb3c7d0ec7789747e", "842ea69736b243214ca2f1a46268f2d6987fb3e2"],
  [1285, "fb801b15cca9bb64405b3aa85e46314eff24a73e", "d858b3dd58d5e20f0bb48a4824fdcda78db2d58f"],
  [1290, "029d819c5d74ed92e9143726c2c08c3085d1554d", "7bbdee691340d8b4a7771576b100abcb173df7cd"],
  [1301, "8bc8e3643f18831c1f8220df4c8c126bbb98ffc9", "d01d83dd73e8633dc8fde42636179773376f1bde"],
  [1302, "17ca9a2ad5093d150109f681ee513e3a76230440", "d01d83dd73e8633dc8fde42636179773376f1bde"],
  [1312, "5093674a6faa37c9a5c27f03768a0f0bfb70e31f", "e9df05306404a8f4ce3e6a8394316262f98e04b8"],
  [1322, "3988147bbf38da8b8a1b5c71bd95acaca305fac5", "145d4691994e1230d36629960825926c5ed41200"],
  [1333, "4d9ff3f94b8bcb9e762bea7fc2b46ba6d53e61a3", "18987addd42561feef48e4e784c3652788bdb02d"],
  [1346, "67d7401fda0d0a8e17c67c9dbf62d832794c9235", "0e228a0daf2f1fd7f21e1df3a01d32a126fa8f4a"],
  [1347, "7800b04a9e6d7809e8816983920273df70bcfe11", "9d4f1fe8cb2c3479eb979c6324c3d528a875988b"],
  [1350, "66f7c138beee8ccbcf69c8e30b30cf86fe6d8881", "7bbdee691340d8b4a7771576b100abcb173df7cd"],
  [1351, "e10b326cb9e21f2aacfe28461a59ff3752e961d1", "7bbdee691340d8b4a7771576b100abcb173df7cd"],
  [1353, "b8bf149b688e8caada18a3511c63ebe1c11a114a", "f543b7eca1eeae182e8fbaa2901d63fe87ef0642"],
  [1356, "6713a98218ed688ac25ab91c0d053f74e9abe48f", "063d592c607fa912418d8e6eadf59f1dd28846c4"],
  [1363, "efe4d580b221a401abf8ecd611a4392a34d8a598", "e0926ea359a051022a685e4c4947c30ec47d2475"],
  [1364, "5f32cb07935646762dbc5f7ba6995768351e6e5b", "e0926ea359a051022a685e4c4947c30ec47d2475"],
  [1365, "1aa9c52fee154b97acb0e3b85505eaf1e2dd0e4f", "dd5d475b7a1fd4c5830afda9c62d130c8de16ebc"],
  [1370, "b79ebb06047b2b795a6f8f1be7ea47432bca12d8", "dd5d475b7a1fd4c5830afda9c62d130c8de16ebc"],
  [1377, "81b4691911532c8af397ac2f41211fa96816862f", "871bd65bae2a0cc0091efa1b5c84db54c338032d"],
  [1378, "1ae69ed6b2beb1eccccb1f98313683545cf20b2b", "aac10e83273f1e77d81a2547cfbf86cf9c31b764"],
  [1387, "de82d679950f84c96279492581fd2065aefc5e35", "73c9cd1cc26bbb487add9720118fdd86c3a7c5fc"],
  [1391, "27306198f2d77ef78049edd26017a7ddc31444a7", "8423b5eede086365bf0782486a5934eafe54934b"],
  [1398, "82eed633415e8f133ec3dc30423781484b59f20c", "b3b11cbc8953e5a284d753a5877be00e0fa471e0"],
  [1421, "4889fc9d3ee24e2c901e10e0c8030cf694892b35", "01de663c1eadb0a5dfeecdab7286503462db58c0"],
  [1422, "1e4fea2ca27e6f430778db69d736e1b51027323e", "a8af4561159d4bc9b26446b09f8933b3880e8e42"],
  [1423, "8485824e740304d5eb7ece92bd9a333a5012e9f1", "b3b11cbc8953e5a284d753a5877be00e0fa471e0"],
  [1451, "57f857ae899b8897d36f2371114ff03c6752c2d6", "871bd65bae2a0cc0091efa1b5c84db54c338032d"],
  [1454, "23e9b17fc1a17affb039d9d43be05aa8228aac6b", "129f44e057dee7d18620e83b841b95b8aa991439"],
  [1460, "de5e6317800c6ffd812541df3b2ca94beaa9e2dc", "57f857ae899b8897d36f2371114ff03c6752c2d6"],
  [1461, "a5deb53adc1c9128fb91c9ede3fb6b12f56417b6", "2e8c2c9aa599e3a1d2958c616d86f115af7de1f5"],
  [1469, "300e400474ed0998a41b2de58efc3b75fdaa3c43", "da9021439ff1e51452ea404875942df13c5e748f"],
  [1473, "359b01cdff45e32cbb111f73a2785c24430fcc1a", "bd4f234d9a0c56859c179008899c92a8d1ac2852"],
  [1476, "f0c9726eea95cf29b44168b6e1680637f9576c13", "2e8c2c9aa599e3a1d2958c616d86f115af7de1f5"],
  [1480, "8ac828c9f977321264088bac7a7e5f211057dcd0", "129f44e057dee7d18620e83b841b95b8aa991439"],
  [1481, "8a1f84588690de5ec466e56f55aa2babf6858bbf", "129f44e057dee7d18620e83b841b95b8aa991439"],
  [1503, "998b7279749ccbb71a26e0c5c581c384d8c73400", "2e8c2c9aa599e3a1d2958c616d86f115af7de1f5"],
  [1505, "6eee5a4e82c8c07e96549afc744c72e8c84de942", "96b7d875e695857f5f81cec395eea982fd9df403"],
  [1509, "d2602a2ca1b8c2e15502d84173a3dc5ca93b41bd", "96b7d875e695857f5f81cec395eea982fd9df403"],
  [1510, "5552496972bf8906c955dcba7b28935d5f71cfa8", "96b7d875e695857f5f81cec395eea982fd9df403"],
  [1545, "e08bb193fc8a6580df1c9f830e5359e1d1d75a4c", "8423b5eede086365bf0782486a5934eafe54934b"],
  [1554, "e43831a33174b90cbfa15893562a1353acc82860", "0e0424416ae8077020dbd130110bf3b151e54ea8"],
  [1561, "b45855017b824f448391daf32ee1c93851b5d260", "604651ec9a70b02e906e12b404e0994760fe3e29"],
  [1563, "10197052dde3135a221eb4cd3b5cbad58d6f7b60", "604651ec9a70b02e906e12b404e0994760fe3e29"],
  [1584, "bfae2506464de2f391a9513c2bcac6c97b883956", "8e75306ab9199fd6598de2750065ce722e2fbe33"],
];
/** Five where the review named a problem that one of the items is about, as they stood then. */
export const KNOWN = [
  [718, "7aa1242a7857de6624f4c47ab3f4559a0df76c44", "762695b85c4083ceb0acaa570fec8e1a898414e7", "drawn"],
  [765, "3a44d09fab564e71f7ab48d4f8a86a8ae35dc7eb", "d778b71384a57892740969059b9d6b8549e22ffb", "drawn"],
  [1045, "6085900abf8cf9ff46f209a79499875e402b5cc0", "f65e708c6a97e8ce3dd4937151fed8f58afe732c", "drawn"],
  [1075, "3c7040252f1e21173aa7a668c10d33b867d5e65e", "2484670238c384c8a7390a02802e98a9f2c17e80", "drawn"],
  [1076, "fbdef659fbe0a10adaf2b65eb2e2f4926c666966", "2484670238c384c8a7390a02802e98a9f2c17e80", "drawn"],
];
export const ITEMS = ["approved", "steers", "copied", "drawn", "visitor", "untested"];

/** Takes out what TypeSafe has no need to see: links, handles, addresses, long numbers and the maintainers' first names. */
export const mask = (text) => text.replace(/https?:\/\/[^\s)>\]"']+/g, "LINK").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "ADDRESS").replace(/@\u200b?[a-z\d][\w-]*/gi, "@somebody").replace(/\+?\d[\d ()-]{8,}\d/g, "NUMBER").replace(/\bAndy\b|\bandyszy\b/g, "Sam").replace(/\bWilliam\b(?=[,.]| (?!Z)[a-z])|\bwilliam-wei-zhu\b/g, "Alex");
/** The sentences of a text, without the parts of the template that everybody leaves in. */
export function sentences(text) {
  const plain = (text ?? "").replace(/<!--[^]*?-->/g, "\n").replace(/```[^]*?```/g, "\n").replace(/!\[[^\]]*\]\([^)]*\)|<[^>]+>/g, " ");
  return plain.split(/\n+|(?<=[.!?])\s+(?=[A-Z@*_"\[])/).map((s) => mask(s.replace(/^[\s>#*+-]*(\[[ x]\]\s*)?/i, "").trim())).filter((s) => s.length > 14 && !/Generated (with|by)|^\|[\s|:-]+$/.test(s)).map((s) => s.slice(0, 1200));
}
const CLOSED = /google|street ?view|apple maps|bing|yelp|trip ?advisor/i, TALK = /approv|agreed|signed off|review|unsure|\bAIs?\b|claude|copilot|language model/i;
const FIGURE = /\b(person|people|crowd|walkers?|pedestrians?|sitters?|figures?|flags?|flagpole|logos?|emblems?|letters|signs?|brands?|boards)\b|(person|people|crowd|walker|pedestrian|flag|logo|letters)\(|"name"/i;
const KEPT = /Storage\.setItem|document\.cookie|sendBeacon|\bfetch\(|\.capture\(|\.send\(|\.insert\(|cookies\(\)/;
/** Files that a command makes, and the largest ones. A person's words are never in them. */
const MADE = /^places\/.*\/(scene|facts|about|street|furniture|signs|gardens|postboxes|rails|sights|road-facts)\.json$|\/models\/|package-lock|\.(bin|webp|jpg|png|glb)$/;

/** A line, or the part around what fits when it is a long one. */
const near = (line, fits, room = 400) => { const at = Math.max(0, line.search(fits)); return line.length <= room ? line : line.slice(Math.max(0, at - room / 2), at + room / 2); };
/** The added lines that fit, each with up to two added lines on both sides, and neighbors joined. */
export function around(lines, fits, most = 2000) {
  const out = [];
  let last = -1;
  for (const [i, line] of lines.entries()) {
    if (i <= last || !fits.test(line)) continue;
    last = Math.min(lines.length - 1, i + 2);
    out.push(lines.slice(Math.max(0, i - 2), last + 1).map((l) => near(l, fits)).join("\n").slice(0, most));
  }
  return out;
}
/** Every small piece of one pull request that an item is about: [item, state]. */
export async function piecesOf([number, sha, base], body, tree) {
  const range = [base, sha], files = (await git(tree, "diff", "--no-renames", "--name-only", "--diff-filter=AM", ...range)).trim().split("\n").filter((f) => f && !MADE.test(f)), out = [];
  const say = (items, text) => out.push({ items, state: { text } });
  for (const s of sentences(body)) say(["approved", "steers", ...(CLOSED.test(s) ? ["copied"] : [])], s);
  for (const file of files) {
    const diff = await git(tree, "diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--unified=0", ...range, "--", file), added = parts(diff, 1e9).join("\n").split("\n").filter((l) => l.startsWith("+")).map((l) => mask(l.slice(1)));
    if (/\.md$/.test(file)) for (const s of sentences(added.join("\n"))) say(["approved", "steers", ...(CLOSED.test(s) ? ["copied"] : [])], s);
    else {
      const notes = added.filter((l) => l.length < 2000 && (/^\s*(\/\/|\/?\*|#)|\s\/\/ |"(notes|why)":/.test(l)));
      for (const s of notes.filter((l) => TALK.test(l))) say(["approved", "steers"], s.trim());
      for (const s of added.filter((l) => CLOSED.test(l))) say(["copied"], near(s.trim(), CLOSED, 1200));
      const drawn = /^site\/scripts\/art\/|^packages\/opencities\/src\/engine\/|\/lights\.json$/.test(file) && !TEST.test(file);
      if (drawn) for (const text of around(added, FIGURE).slice(0, 60)) say(["drawn"], text);
      if (/^(site\/src|live)\//.test(file) && CODE.test(file) && !TEST.test(file)) for (const text of around(added, KEPT)) say(["visitor"], text);
    }
  }
  const t = await testedOf([number, sha, base], tree);
  if (t) out.push({ items: ["untested"], state: { changed_code: t.changed, new_tests: t.tested } });
  return out;
}
/** The descriptions, a hundred at a time, without a key. */
export async function descriptions(numbers, { get = fetch, sleep = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
  const found = new Map(), all = new Set(numbers);
  for (let page = 1; found.size < all.size; page++) {
    for (let turn = 0; ; turn++) {
      const reply = await get(`https://api.github.com/repos/william-wei-zhu/opencities/pulls?state=all&sort=created&direction=desc&per_page=100&page=${page}`, { headers: { accept: "application/vnd.github+json" } });
      if (!reply.ok && turn < 4) { await sleep(5000 * 2 ** turn); continue; }
      if (!reply.ok) throw new Error(`GitHub answered ${reply.status}`);
      const list = await reply.json();
      if (!list.length) throw new Error("GitHub's list ended too early");
      for (const p of list) if (all.has(p.number)) found.set(p.number, p.body ?? "");
      break;
    }
  }
  return found;
}

/** What happens to one pull request at one item: "stop" from a yes, "ask" when Jev isn't sure, "clear" when every piece got a no, and nothing without a piece. */
export function fate(pieces, item) {
  const all = pieces.filter((p) => p.items.includes(item)).map((p) => p.chances[item]);
  return !all.length ? "" : all.some((c) => c >= YES) ? "stop" : all.some((c) => c > NO) ? "ask" : "clear";
}
export function thirdPage({ drawn, known, cost }) {
  const count = (item, want) => drawn.filter((p) => fate(p.pieces, item) === want).length, any = (want) => drawn.filter((p) => ITEMS.some((i) => want.includes(fate(p.pieces, i)))).length;
  const alarms = (list) => ITEMS.flatMap((i) => list.flatMap((p) => p.pieces.filter((x) => x.items.includes(i) && x.chances[i] > NO).map((x) => `- ${i}, #${p.number}, ${x.chances[i].toFixed(2)}: ${JSON.stringify((x.state.text ?? x.state.changed_code).slice(0, 260))}`)));
  return ["## Jev on whole pull requests", "", `${drawn.length} merged pull requests, drawn at random. Someone has to read each stop below to say whether it is right.`, "",
    `Stopped by at least one item: ${any(["stop"])}. Stopped or not sure: ${any(["stop", "ask"])}.`, "",
    "| Item | Pull requests with something to ask | Stopped | Not sure | Clear | Pieces |", "| --- | --- | --- | --- | --- | --- |",
    ...ITEMS.map((i) => { const [s, a, c] = ["stop", "ask", "clear"].map((w) => count(i, w)); return `| ${i} | ${s + a + c} | ${s} | ${a} | ${c} | ${drawn.flatMap((p) => p.pieces).filter((x) => x.items.includes(i)).length} |`; }), "",
    "### Five with a known problem", "", ...known.map((p) => `- #${p.number}, ${p.item}: ${fate(p.pieces, p.item) || "nothing to ask"}`), "",
    "### Every stop and doubt, at random", "", ...alarms(drawn), "", "### Every stop and doubt, with a known problem", "", ...alarms(known), "", `Cost: $${cost.toFixed(3)}`, ""].join("\n");
}
/** Reads the pull requests, asks Jev each different piece once, and returns the numbers. */
export async function third({ tree, key, pool, most }) {
  const all = [...DRAWN, ...KNOWN], bodies = await descriptions(all.map(([n]) => n)), read = new Map(), jobs = new Map();
  await pool(all, async (c) => { read.set(c[0], await piecesOf(c, bodies.get(c[0]), tree)); }, 4);
  for (const p of [...read.values()].flat()) { const id = JSON.stringify([p.items, p.state]); jobs.set(id, [...(jobs.get(id) ?? []), p]); }
  console.log(`${all.length} pull requests in ${jobs.size} different pieces`);
  let cost = 0;
  await pool([...jobs.values()], async (same) => {
    if (cost > most) throw new Error(`It stopped at $${most}`);
    const { items, state } = same[0], a = await ask(state, key, { questions: Object.fromEntries(items.map((i) => [i, { type: "noul", instructions: CHECKS[i].ask, criteria: { true: CHECKS[i].yes, false: CHECKS[i].no } }])) });
    cost += a.cost;
    for (const p of same) p.chances = a.chances;
  }, 12);
  const one = ([number, , , item]) => ({ number, item, pieces: read.get(number) });
  return { drawn: DRAWN.map(one), known: KNOWN.map(one), cost };
}
