// Cloudflare Worker（ダッシュボードで Worker を作って、このコードを貼り付ける）
// 必要な設定：R2バケットを「BUCKET」という名前でバインドする（Settings → Bindings）
const PROJECT_ID = "commandler";
const PLANS = {}; // 例: {"Firebaseのuid":"GOLD"}  未登録の人は COPPER
const FILES = { "copper-sample.mcworld": "COPPER" }; // R2のファイル名 → 必要な最低プラン
const RANK = { COPPER: 0, IRON: 1, GOLD: 2, DIAMOND: 3, NETHERITE: 4, COMMAND: 5 };
const SECRET = "17af6e526e3161a8cd4e2e3d4f4d060f0f9c947b2456335922f903a54fd75bc7";
const TTL = 60;
const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
// 無料で配るコマンド一覧（サイトが /api/commands から取得する）
const COMMANDS = {"data":[["basic","gamemode","ゲームモードを変更","サバイバル、クリエイティブ、アドベンチャー、スペクテイターを切り替えます。","/gamemode <survival|creative|adventure|spectator> [対象]","/gamemode creative","自分をクリエイティブにします。"],["basic","kill","エンティティを倒す","対象を即座に倒します。対象を省略すると自分が倒れます。","/kill [対象]","/kill @e[type=zombie]","ゾンビをすべて倒します。"],["basic","effect","ステータス効果を付ける","移動速度上昇や暗視などの効果を付与・解除します。","/effect give <対象> <効果> [秒] [強さ] [パーティクル非表示]","/effect give @s night_vision 999999 0 true","自分に暗視をずっと付けます。"],["basic","xp","経験値を操作","経験値ポイントやレベルを増減します。","/xp add <対象> <量> [points|levels]","/xp add @s 30 levels","30レベル追加します。"],["basic","difficulty","難易度を変更","ピースフルからハードまで切り替えます。","/difficulty <peaceful|easy|normal|hard>","/difficulty peaceful","敵モブが出なくなります。"],["basic","say","全員にメッセージを送る","チャットにメッセージを表示します。","/say <メッセージ>","/say 集合してください","全員のチャットに表示されます。"],["basic","op","オペレーター権限を付与","マルチサーバーでコマンドを使える権限を与えます。","/op <プレイヤー名>","/op Steve","Steveにコマンド権限を与えます。"],["item","give","アイテムを渡す","指定したアイテムを指定した数だけ渡します。","/give <対象> <アイテム> [数]","/give @s diamond_sword 1","自分にダイヤの剣を渡します。"],["item","clear","アイテムを消す","インベントリからアイテムを削除します。","/clear [対象] [アイテム] [数]","/clear @s cobblestone","自分の丸石をすべて消します。"],["item","enchant","エンチャントを付ける","手に持っているアイテムにエンチャントを付けます。","/enchant <対象> <エンチャント> [レベル]","/enchant @s sharpness 5","手持ちの武器にダメージ増加Vを付けます。"],["world","time","時間を変更","昼夜を切り替えたり、時間を数値で指定します。","/time set <day|night|noon|midnight|数値>","/time set day","朝にします。"],["world","weather","天気を変更","晴れ、雨、雷雨に切り替えます。","/weather <clear|rain|thunder> [秒]","/weather clear","晴れにします。"],["world","gamerule","ゲームルールを変更","持ち物保持や昼夜の進行など、世界のルールを設定します。","/gamerule <ルール名> <値>","/gamerule keepInventory true","死んでもアイテムを落とさなくなります。"],["world","setworldspawn","ワールドのスポーン地点を設定","新規プレイヤーが最初に現れる地点を決めます。","/setworldspawn [x y z]","/setworldspawn ~ ~ ~","今いる場所をワールドスポーンにします。"],["world","spawnpoint","リスポーン地点を設定","指定したプレイヤーが復活する地点を決めます。","/spawnpoint [対象] [x y z]","/spawnpoint @s ~ ~ ~","今いる場所をリスポーン地点にします。"],["world","seed","シード値を表示","ワールドのシード値をチャットに表示します。","/seed","/seed","同じ地形のワールドを作るときに使います。"],["world","summon","エンティティを召喚","モブやアイテムなどをその場に呼び出します。","/summon <エンティティ> [x y z]","/summon minecraft:horse ~ ~ ~","足元に馬を召喚します。"],["move","tp","テレポート","プレイヤーや他のエンティティを指定の場所へ移動します。","/tp [対象] <x y z | 移動先の対象>","/tp @s 100 80 -250","座標 100 80 -250 に移動します。"],["move","locate","構造物やバイオームを探す","最も近い村や要塞などの座標を教えてくれます。","/locate <structure|biome> <名前>","/locate structure minecraft:village_plains","近くの平原の村を探します。"],["build","setblock","ブロックを1つ置く","指定した座標にブロックを設置します。","/setblock <x y z> <ブロック> [replace|destroy|keep]","/setblock ~ ~1 ~ minecraft:glowstone","頭上にグロウストーンを置きます。"],["build","fill","範囲をブロックで埋める","2点で囲んだ範囲をまとめてブロックで埋めます。","/fill <x1 y1 z1> <x2 y2 z2> <ブロック> [モード]","/fill ~-5 ~ ~-5 ~5 ~ ~5 minecraft:stone","足元に10×10の石の床を作ります。"],["build","clone","範囲をコピー","指定した範囲の建物を別の場所に複製します。","/clone <x1 y1 z1> <x2 y2 z2> <x y z>","/clone ~ ~ ~ ~10 ~10 ~10 ~20 ~ ~","10×10×10の範囲を20ブロック先にコピーします。"],["system","scoreboard","スコアボード（目標の作成）","スコアを記録する「目標」を作ったり、サイドバーなどに表示したりします。","/scoreboard objectives <add|remove|list|setdisplay> ...","/scoreboard objectives add kills playerKillCount","プレイヤーを倒した数を記録する目標 kills を作ります。"],["system","scoreboard","スコアボード（スコアの操作）","プレイヤーやエンティティのスコアを設定・加算・計算します。","/scoreboard players <set|add|remove|reset|get|operation> <対象> <目標> [値]","/scoreboard players add @s coins 10","自分の coins スコアを10増やします。"],["system","tag","タグを付ける","エンティティにタグを付けて、セレクタで絞り込めるようにします。","/tag <対象> <add|remove|list> [タグ名]","/tag @s add vip","自分に vip タグを付けます。"],["system","team","チームを作る","チームの作成、色の設定、メンバー追加ができます。","/team <add|remove|join|leave|modify|list> ...","/team add red","red というチームを作ります。"],["system","data","NBTデータを読み書き","エンティティ、ブロック、ストレージのNBTデータを取得・変更します。","/data <get|merge|modify|remove> <entity|block|storage> ...","/data get entity @s Health","自分の体力を表示します。"],["system","function","ファンクションを実行","データパック内のファンクション（コマンドの集まり）を実行します。","/function <名前空間:パス>","/function mypack:start","mypack の start ファンクションを実行します。"],["system","schedule","コマンドを遅延実行","ファンクションを指定した時間のあとに実行します。","/schedule function <名前> <時間> [append|replace]","/schedule function mypack:loop 1s","1秒後に loop を実行します。"],["system","trigger","トリガーを使う","コマンド権限のないプレイヤーでも自分で実行できる、スコア変更用のコマンドです。","/trigger <目標> [add|set <値>]","/trigger shop set 1","shop スコアを1にします。"],["system","tick","ティック（ゲーム速度）の操作","ゲームの進む速さを変えたり、止めたり、1ステップずつ進めたりします。1.20.3以降。","/tick <rate|freeze|unfreeze|step|sprint|query> [値]","/tick rate 40","ゲーム速度を1秒あたり40ティックにします（通常は20）。"],["system","forceload","チャンクを常に読み込む","プレイヤーが離れていても、指定したチャンクを動かし続けます。Java版でティック領域にあたる機能です。","/forceload <add|remove|query> <x z>","/forceload add ~ ~","今いるチャンクを常に読み込みます。"],["system","tickingarea","ティック領域（統合版）","統合版（Bedrock）専用。指定したエリアを常に動かし続けます。Java版では /forceload を使います。","/tickingarea add <x1 y1 z1> <x2 y2 z2> [名前]","/tickingarea add ~ ~ ~ ~15 ~ ~15 farm","農場用のエリア farm を常時読み込みにします。"],["basic","title","タイトルを表示","画面中央に大きなタイトルやサブタイトルを表示します。","/title <対象> <title|subtitle|actionbar|clear|reset|times> ...","/title @a title {\"text\":\"START\"}","全員に START と表示します。"],["basic","tellraw","装飾つきメッセージを送る","色や装飾をつけたメッセージをJSON形式で送ります。","/tellraw <対象> <JSONテキスト>","/tellraw @a {\"text\":\"Hello\",\"color\":\"gold\"}","金色の Hello を全員に表示します。"],["basic","advancement","進捗を付与・取り消し","プレイヤーの進捗を付与したり取り消したりします。","/advancement <grant|revoke> <対象> <only|from|until|through|everything> ...","/advancement grant @s everything","すべての進捗を付与します。"],["item","item","スロットのアイテムを置き換える","プレイヤーやブロックのスロットにアイテムを直接設定します。","/item replace <entity|block> <対象> <スロット> with <アイテム> [数]","/item replace entity @s weapon.mainhand with diamond_sword","メインハンドをダイヤの剣にします。"],["world","worldborder","ワールドボーダー","ワールドの境界の大きさや中心、ダメージなどを設定します。","/worldborder <set|add|center|get|damage|warning> ...","/worldborder set 1000","一辺1000ブロックの範囲にします。"],["world","particle","パーティクルを出す","指定した位置に演出用のパーティクルを出します。","/particle <パーティクル> [x y z] [dx dy dz] [速度] [数]","/particle minecraft:flame ~ ~1 ~ 0.5 0.5 0.5 0.01 50","頭上に炎のパーティクルを出します。"],["world","playsound","効果音を鳴らす","指定した効果音を再生します。","/playsound <音> <音源の種類> <対象> [x y z] [音量] [音程]","/playsound minecraft:entity.player.levelup master @s","レベルアップ音を鳴らします。"],["move","spreadplayers","ランダムに散らばらせる","指定した範囲内に、エンティティをランダムに分散させます。","/spreadplayers <x> <z> <間隔> <最大距離> <チーム別> <対象>","/spreadplayers 0 0 10 100 false @a","原点から半径100以内に全員をばらまきます。"]],"expl":{"gamemode":"survival=サバイバル。体力や空腹があり、素材を集めて遊ぶ通常のモードです。|creative=クリエイティブ。アイテムが無限で、空を飛べて、ダメージも受けません。|adventure=アドベンチャー。ブロックの破壊や設置ができず、配布マップを遊ぶ用です。|spectator=スペクテイター。壁を通り抜けて観戦だけができます。|対象=省略すると自分です。@a を使うと全員に変えられます。","effect":"give=効果を付けます。効果名のあとに、秒数と強さ（0が最弱）を指定します。|clear=効果を消します。効果名を省略するとすべて消えます。|効果名=speed、night_vision、regeneration など。|最後の true=画面の粒子表示を隠します。","xp":"add=経験値を増やします。マイナスの数で減らせます。|set=経験値をその数にします。|query=今の値を表示します。|points=経験値ポイントとして数えます。|levels=レベルとして数えます。","difficulty":"peaceful=敵モブが出ず、体力も自然に回復します。|easy=敵は出ますが、ダメージは弱めです。|normal=標準の難易度です。|hard=敵が強く、空腹でも倒れる最も厳しい難易度です。","time":"set=時間を指定の値にします。|day=朝（1000）です。|noon=正午（6000）です。|night=夜（13000）です。|midnight=真夜中（18000）です。|数値=0〜24000の好きな時間を指定できます。","weather":"clear=晴れにします。|rain=雨にします。寒い場所では雪になります。|thunder=雷雨にします。|秒=省略できます。その天気が続く時間です。","gamerule":"ルール名=keepInventory（死んでも持ち物を落とさない）、doDaylightCycle（時間が進む）、mobGriefing（モブがブロックを壊す）などです。|値=true で有効、false で無効です。数字で指定するルールもあります。","locate":"structure=村や要塞などの構造物を探します。|biome=バイオームを探します。|名前=minecraft:village_plains のように、名前空間つきで指定します。","setblock":"replace=すでにあるブロックを置き換えます。何も付けないとこの動作です。|destroy=今あるブロックを壊してアイテムを落としてから置きます。|keep=空気のときだけ置きます。","fill":"replace=範囲内のブロックを置き換えます。ブロック名を足すと、そのブロックだけを置き換えます。|destroy=壊してアイテムを落としながら埋めます。|hollow=外側だけ作り、中を空気にします。|outline=外側だけ作り、中は変えません。|keep=空気の場所だけ埋めます。","clone":"replace=すべてをコピーします。|masked=空気以外のブロックだけコピーします。|move=コピー元を消して移動させます。|force=範囲が重なっていても実行します。","scoreboard-obj":"add=目標を作ります。条件（dummy など）を指定します。|remove=目標を消します。|list=目標の一覧を表示します。|setdisplay=sidebar や list など、画面の場所に目標を表示します。","scoreboard-pl":"set=スコアをその値にします。|add=値を足します。|remove=値を引きます。|reset=スコアを消します。|get=今のスコアを表示します。|operation=スコア同士で代入や足し算をします。","tag":"add=タグを付けます。|remove=タグを外します。|list=付いているタグの一覧を表示します。","team":"add=チームを作ります。|remove=チームを消します。|join=対象をチームに入れます。|leave=チームから外します。|modify=色や味方への攻撃可否などの設定を変えます。|list=チームの一覧を表示します。","data":"get=データを表示します。|merge=指定した値を上書きして足します。|modify=リストなどを細かく書き換えます。|remove=データの一部を消します。|entity=エンティティのデータが対象です。|block=チェストなどブロックのデータが対象です。|storage=自由に使える保存場所が対象です。","schedule":"function=ファンクションを予約します。|append=同じ予約があっても追加します。|replace=同じ予約があれば置き換えます。何も付けないとこの動作です。|時間=1s（秒）、10t（ティック）、1d（日）の形で指定します。","trigger":"add=スコアに値を足します。|set=スコアをその値にします。","tick":"rate=1秒あたりのティック数を変えます。標準は20です。|freeze=ゲームの時間を止めます。|unfreeze=止めた時間を再び動かします。|step=止まっている間に、指定した分だけ進めます。|sprint=指定した分を最速で進めます。|query=今の速度を表示します。","forceload":"add=チャンクを常に読み込む状態にします。|remove=その設定を解除します。|query=常時読み込みかどうかを調べます。","tickingarea":"add=常時読み込むエリアを追加します。|remove=エリアを削除します。|list=エリアの一覧を表示します。","title":"title=画面中央に大きなタイトルを出します。|subtitle=タイトルの下に小さな文字を出します。|actionbar=ホットバーの上に短く出します。|clear=今の表示を消します。|reset=設定を初期状態に戻します。|times=出る・留まる・消えるまでの長さを決めます。","tellraw":"text=表示する文字です。|color=文字の色です。gold や red などが使えます。","advancement":"grant=進捗を付与します。|revoke=進捗を取り消します。|only=指定した進捗だけが対象です。|from=その進捗と、その先のものすべてが対象です。|until=その進捗と、そこまでの前提すべてが対象です。|through=前提から先まで、つながるものすべてが対象です。|everything=すべての進捗が対象です。","item":"replace=スロットのアイテムを置き換えます。|modify=スロットのアイテムをルールに沿って変更します。|entity=プレイヤーなどが対象です。|block=チェストなどのブロックが対象です。","worldborder":"set=境界の大きさを設定します。|add=今の大きさに足します。|center=境界の中心を決めます。|get=今の大きさを表示します。|damage=境界の外に出たときのダメージを決めます。|warning=警告を出す距離や時間を決めます。","playsound":"master=全体の音量に従います。|music=音楽として扱います。|record=ジュークボックスの音量に従います。|weather=天気の音量に従います。|block=ブロックの音量に従います。|hostile=敵モブの音量に従います。|neutral=動物などの音量に従います。|player=プレイヤーの音量に従います。|ambient=環境音の音量に従います。|voice=声の音量に従います。","spreadplayers":"間隔=対象同士が最低これだけ離れます。|最大距離=中心から、この範囲の中に散らばります。|チーム別=true にすると、チームごとにまとまって散らばります。"}};
const enc = new TextEncoder();
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function same(a, b) {
  const [x, y] = await Promise.all([a, b].map(async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)))));
  return x === y;
}

async function verifyIdToken(token) {
  const [h, p, s] = token.split(".");
  const dec = new TextDecoder();
  const header = JSON.parse(dec.decode(b64u(h)));
  const payload = JSON.parse(dec.decode(b64u(p)));
  if (header.alg !== "RS256") throw new Error("alg");
  const jwks = await (await fetch(JWKS_URL, { cf: { cacheTtl: 3600 } })).json();
  const jwk = jwks.keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("kid");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(s), enc.encode(h + "." + p));
  if (!ok || payload.aud !== PROJECT_ID || payload.iss !== "https://securetoken.google.com/" + PROJECT_ID || payload.exp < Date.now() / 1000 || !payload.sub) throw new Error("token");
  return payload;
}
async function sign(text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}

async function getUser(req) {
  return verifyIdToken((req.headers.get("Authorization") || "").replace(/^Bearer /, ""));
}
const rand = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
async function currentIconId(env, uid) {
  const o = await env.BUCKET.get("iconmeta/" + uid);
  if (!o) return null;
  try { return (await o.json()).id || null; } catch (e) { return null; }
}

// ===== アカウント（名前・パスワード）。秘密の鍵 FIREBASE_SERVICE_ACCOUNT が必要 =====
const PBKDF2_ITER = 30000; // 無料プランのCPU時間に収まるよう控えめ。パスワードは10文字以上にしている
const fromHex = (s) => Uint8Array.from(s.match(/../g) || [], (h) => parseInt(h, 16));
async function pbkdf2(password, saltBytes, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: iter }, key, 256));
}
const nameKeyOf = (n) => n.normalize("NFKC").toLowerCase();
const validName = (n) => /^[\p{L}\p{N}_-]{2,20}$/u.test(n);
async function getJson(env, key) {
  const o = await env.BUCKET.get(key);
  if (!o) return null;
  try { return await o.json(); } catch (e) { return null; }
}
const putJson = (env, key, v) => env.BUCKET.put(key, JSON.stringify(v), { httpMetadata: { contentType: "application/json" } });
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function customToken(env, uid) {
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const body = b64url(enc.encode(JSON.stringify({ iss: sa.client_email, sub: sa.client_email, aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit", iat: now, exp: now + 3600, uid })));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(head + "." + body));
  return head + "." + body + "." + b64url(sig);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    // ALLOW_ORIGIN（環境変数）に書いたサイトだけ、ブラウザから呼べる。カンマ区切りで複数OK
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOW_ORIGIN || "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
    const originOk = !origin || allowed.includes(origin);
    const cors = { Vary: "Origin" };
    if (origin && allowed.includes(origin)) {
      cors["Access-Control-Allow-Origin"] = origin;
      cors["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
      cors["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS";
    }
    const reply = (body, status = 200) => new Response(body, { status, headers: cors });
    if (req.method === "OPTIONS") return reply(null);
    if (path.startsWith("/api/") && !path.startsWith("/api/upload/") && !originOk) return reply("forbidden origin", 403);

    // アップロード：PUT /api/upload/<ファイル名>  合言葉(UPLOAD_TOKEN)が合う人だけ。ブラウザからは一切不可
    if (path.startsWith("/api/upload/") && req.method === "PUT") {
      if (origin) return reply("forbidden", 403);
      const given = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
      if (!env.UPLOAD_TOKEN || !(await same(given, env.UPLOAD_TOKEN))) return reply("unauthorized", 401);
      const file = decodeURIComponent(path.slice("/api/upload/".length));
      if (!FILES[file]) return reply("unknown file", 404);
      await env.BUCKET.put(file, req.body, { httpMetadata: { contentType: "application/octet-stream" } });
      return reply("ok");
    }

    if (path === "/api/link" && req.method === "POST") {
      try {
        const user = await verifyIdToken((req.headers.get("Authorization") || "").replace(/^Bearer /, ""));
        const { file } = await req.json();
        const need = FILES[file];
        if (!need) return reply("not found", 404);
        const plan = PLANS[user.sub] || "COPPER";
        if ((RANK[plan] ?? 0) < RANK[need]) return reply("plan required", 403);
        if (!(await env.BUCKET.head(file))) return reply("file missing", 404);
        const ttl = Math.min(Math.max(Number(env.LINK_TTL) || TTL, 10), 3600); // 環境変数 LINK_TTL（秒）で変更可。10〜3600秒
        const exp = Math.floor(Date.now() / 1000) + ttl;
        const sig = await sign(file + "." + exp);
        return Response.json({ url: `${url.origin}/dl/${encodeURIComponent(file)}?exp=${exp}&sig=${sig}`, expiresIn: ttl, expiresAt: exp }, { headers: cors });
      } catch (e) {
        return reply("unauthorized", 401);
      }
    }

    if (path.startsWith("/dl/") && req.method === "GET") {
      const file = decodeURIComponent(path.slice(4));
      const exp = Number(url.searchParams.get("exp"));
      const sig = url.searchParams.get("sig") || "";
      if (!FILES[file] || !exp || exp < Date.now() / 1000 || sig !== (await sign(file + "." + exp))) return reply("expired or invalid", 403);
      const obj = await env.BUCKET.get(file);
      if (!obj) return reply("not found", 404);
      return new Response(obj.body, { headers: { ...cors, "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "no-store" } });
    }
        // アイコン：自分の情報 / 変更 / 削除。変更・削除すると前のアイコンのファイル（=リンク）はR2から消える
    if (path === "/api/me" && req.method === "GET") {
      try {
        const user = await getUser(req);
        const id = await currentIconId(env, user.sub);
        const ac = (await getJson(env, "acct/uid/" + user.sub)) || {};
        return Response.json({ icon: id ? `${url.origin}/icon/${id}` : null, plan: PLANS[user.sub] || "COPPER", name: ac.name || "", hasPassword: !!ac.hash }, { headers: cors });
      } catch (e) { return reply("unauthorized", 401); }
    }
    if (path === "/api/icon" && (req.method === "POST" || req.method === "DELETE")) {
      let user;
      try { user = await getUser(req); } catch (e) { return reply("unauthorized", 401); }
      const oldId = await currentIconId(env, user.sub);
      let newId = null;
      if (req.method === "POST") {
        const buf = await req.arrayBuffer();
        const sig = new Uint8Array(buf.slice(0, 8)).join(",");
        if (buf.byteLength > 1000000 || sig !== "137,80,78,71,13,10,26,10") return reply("bad image", 400);
        newId = rand();
        await env.BUCKET.put("icons/" + newId, buf, { httpMetadata: { contentType: "image/png" } });
        await env.BUCKET.put("iconmeta/" + user.sub, JSON.stringify({ id: newId }));
      } else {
        await env.BUCKET.delete("iconmeta/" + user.sub);
      }
      if (oldId) await env.BUCKET.delete("icons/" + oldId);
      return Response.json({ icon: newId ? `${url.origin}/icon/${newId}` : null }, { headers: cors });
    }
    if (path.startsWith("/icon/") && req.method === "GET") {
      const id = path.slice(6);
      if (!/^[0-9a-f]{32}$/.test(id)) return reply("not found", 404);
      const o = await env.BUCKET.get("icons/" + id);
      if (!o) return reply("not found", 404);
      return new Response(o.body, { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
    }
    // 診断用：設定が入っているか、R2にファイルがあるかを true/false で返す（秘密の値は返さない）
    if (path === "/api/health" && req.method === "GET") {
      const files = {};
      for (const f of Object.keys(FILES)) files[f] = env.BUCKET ? !!(await env.BUCKET.head(f)) : false;
      return Response.json({ bucket: !!env.BUCKET, uploadToken: !!env.UPLOAD_TOKEN, allowOriginCount: allowed.length, files }, { headers: cors });
    }
    // 名前の設定・変更（ほかの人と同じ名前は不可）
    if (path === "/api/account/name" && req.method === "POST") {
      let user;
      try { user = await getUser(req); } catch (e) { return reply("unauthorized", 401); }
      const { name } = await req.json().catch(() => ({}));
      if (typeof name !== "string" || !validName(name.trim())) return reply("bad name", 400);
      const nm = name.trim(), key = nameKeyOf(nm);
      const taken = await getJson(env, "acct/name/" + encodeURIComponent(key));
      if (taken && taken.uid !== user.sub) return reply("name taken", 409);
      const ac = (await getJson(env, "acct/uid/" + user.sub)) || {};
      if (ac.nameKey && ac.nameKey !== key) await env.BUCKET.delete("acct/name/" + encodeURIComponent(ac.nameKey));
      await putJson(env, "acct/name/" + encodeURIComponent(key), { uid: user.sub });
      await putJson(env, "acct/uid/" + user.sub, { ...ac, name: nm, nameKey: key });
      return Response.json({ ok: true, name: nm }, { headers: cors });
    }
    // パスワードの設定・変更：直前（5分以内）に、今のアカウントで再ログインした人だけ
    if (path === "/api/account/password" && req.method === "POST") {
      let user;
      try { user = await getUser(req); } catch (e) { return reply("unauthorized", 401); }
      if (!user.auth_time || Date.now() / 1000 - user.auth_time > 300) return reply("reauth required", 403);
      const { password } = await req.json().catch(() => ({}));
      if (typeof password !== "string" || password.length < 10 || password.length > 128) return reply("bad password", 400);
      const ac = (await getJson(env, "acct/uid/" + user.sub)) || {};
      if (!ac.nameKey) return reply("set name first", 400);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      await putJson(env, "acct/uid/" + user.sub, { ...ac, salt: hex(salt), iter: PBKDF2_ITER, hash: await pbkdf2(password, salt, PBKDF2_ITER) });
      return Response.json({ ok: true }, { headers: cors });
    }
    // 名前+パスワードでログイン：5回失敗すると15分ロック。名前がなくても同じ計算をして、違いを見分けられないようにする
    if (path === "/api/login/password" && req.method === "POST") {
      const { name, password } = await req.json().catch(() => ({}));
      if (typeof name !== "string" || typeof password !== "string" || !validName(name.trim())) return reply("invalid", 401);
      const key = nameKeyOf(name.trim()), lockKey = "fail/" + encodeURIComponent(key);
      const lock = (await getJson(env, lockKey)) || { n: 0, until: 0 };
      if (lock.until > Date.now() / 1000) return reply("locked", 429);
      const idx = await getJson(env, "acct/name/" + encodeURIComponent(key));
      const ac = idx ? await getJson(env, "acct/uid/" + idx.uid) : null;
      const got = await pbkdf2(password, ac && ac.salt ? fromHex(ac.salt) : new Uint8Array(16), (ac && ac.iter) || PBKDF2_ITER);
      const ok = !!(ac && ac.hash) && (await same(got, ac.hash));
      if (!ok) {
        lock.n += 1;
        if (lock.n >= 5) { lock.until = Math.floor(Date.now() / 1000) + 900; lock.n = 0; }
        await putJson(env, lockKey, lock);
        return reply("invalid", 401);
      }
      if (lock.n) await env.BUCKET.delete(lockKey);
      return Response.json({ token: await customToken(env, idx.uid) }, { headers: cors });
    }
    if (path === "/api/commands" && req.method === "GET") {
      return new Response(JSON.stringify(COMMANDS), { headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }
    return reply("ok");
  },
};
