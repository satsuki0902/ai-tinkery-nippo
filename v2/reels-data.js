// リール（鍵付き）とプレミアリーグの試合の投稿、特化型のサブチャンネル（2026-12-21）。~/welcolumn_reels_work/build_data.py で作る
(() => { const add = [{"id": "shrine", "owner": "satsuki", "name": "神社仏閣", "en": "Shrines & Temples", "sub": "神社とお寺", "tier": "sub", "icon": "⛩️", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/shrine.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}, {"id": "ramen", "owner": "satsuki", "name": "ラーメン", "en": "Ramen", "sub": "行ったラーメン屋", "tier": "sub", "icon": "🍜", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/ramen.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}, {"id": "aquarium", "owner": "satsuki", "name": "水族館", "en": "Aquariums", "sub": "水族館の記録", "tier": "sub", "icon": "🪼", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/aquarium.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}, {"id": "botanical", "owner": "satsuki", "name": "植物園", "en": "Botanical Gardens", "sub": "植物園と温室", "tier": "sub", "icon": "🌿", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/botanical.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}, {"id": "museum", "owner": "satsuki", "name": "美術館", "en": "Museums", "sub": "美術館と博物館", "tier": "sub", "icon": "🖼️", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/museum.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}, {"id": "zoo", "owner": "satsuki", "name": "動物園", "en": "Zoos", "sub": "動物園の記録", "tier": "sub", "icon": "🦒", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/zoo.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}, {"id": "sea", "owner": "satsuki", "name": "海", "en": "Seaside", "sub": "海岸・岬・洞窟", "tier": "sub", "icon": "🌊", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/sea.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}, {"id": "scenery", "owner": "satsuki", "name": "絶景", "en": "Scenery", "sub": "山・滝・谷・棚田", "tier": "sub", "icon": "🏞️", "grad": ["#9aa0a6", "#4a4f55"], "photo": "img/ch/scenery.jpg", "star": false, "series": [], "added": "2026-12-21", "view": "reel"}];
  const k = CHANNELS.findIndex(c => c.id === 'other'); CHANNELS.splice(k < 0 ? CHANNELS.length : k + 1, 0, ...add); })();
const REELS_CFG = {
 "index": "i/8c43160c8bcec4d0e8e7c73e.bin",
 "base": "https://welcolumn-media.welcolumn-voice.workers.dev/",
 "leeds": [
  {
   "id": "leeds-2627-01",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-08-23",
   "time": "01:56",
   "title": "開幕戦、フォレストに1-0",
   "text": "PL 第1節（アウェー）ノッティンガム・フォレスト戦 1-0\n\nアウェーのシティ・グラウンドで開幕戦。88分、シュタッハの直接FKがニアを抜いて1-0で勝ち切り。田中碧はベンチ入りしたけど出番なし。9位スタート。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DcWSJYeiTAo/",
    "https://www.instagram.com/p/DcWY90MiBxu/"
   ],
   "thumb": "img/leeds/DcWSJYeiTAo.jpg"
  },
  {
   "id": "leeds-2627-02",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-08-26",
   "time": "07:01",
   "title": "カップ戦もフォレストに2-0",
   "text": "カラバオ杯 2回戦（アウェー）ノッティンガム・フォレスト戦 2-0\n\n4日で2回目のシティ・グラウンド。メンバーを入れ替えて、50分ジェームズ、75分ジャスティンで2-0。田中碧は先発して68分まで。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DceqZEti0pb/",
    "https://www.instagram.com/p/DceugTviC2b/"
   ],
   "thumb": "img/leeds/DceqZEti0pb.jpg"
  },
  {
   "id": "leeds-2627-03",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-08-30",
   "time": "23:57",
   "title": "ホーム初戦はブレントフォードと1-1",
   "text": "PL 第2節（ホーム）ブレントフォード戦 1-1\n\nエランド・ロードでの初戦。41分に先制されて、79分にキャルヴァート＝ルーウィンがヌメチャのクロスを押し込んで同点。田中碧は後半から出場。8位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/Dcqx0PDiZbJ/",
    "https://www.instagram.com/p/DcrbORRilvX/"
   ],
   "thumb": "img/leeds/Dcqx0PDiZbJ.jpg"
  },
  {
   "id": "leeds-2627-04",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-09-06",
   "time": "00:59",
   "title": "ブライトンと1-1、田中碧がアシスト",
   "text": "PL 第3節（アウェー）ブライトン戦 1-1\n\n15分、田中碧の折り返しからボーグルが先制。田中はバー直撃と、オフサイドで取り消しのゴールも。71分に追いつかれて1-1。9位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/Dc6VtnlC4pB/",
    "https://www.instagram.com/p/Dc6KkAiKlhL/"
   ],
   "thumb": "img/leeds/Dc6VtnlC4pB.jpg"
  },
  {
   "id": "leeds-2627-05",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-09-10",
   "time": "06:13",
   "title": "カップ戦、チェルシーに3-6で敗退",
   "text": "カラバオ杯 3回戦（アウェー）チェルシー戦 3-6\n\n後半の頭まで2-0でリード（23分ムハレモヴィッチ、48分アーロンソン）。そこから12分で4失点して逆転される。キャルヴァート＝ルーウィンが1点返すも3-6。カラバオ杯はここまで。田中碧は67分から。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DdFMz3TCvxT/",
    "https://www.instagram.com/p/DdFCaJViMhI/"
   ],
   "thumb": "img/leeds/DdFMz3TCvxT.jpg"
  },
  {
   "id": "leeds-2627-06",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-09-15",
   "time": "05:40",
   "title": "ニューカッスルに4-1、3位へ",
   "text": "PL 第4節（ホーム）ニューカッスル戦 4-1\n\n月曜夜のホーム。32分、田中碧のシュートが当たってオウンゴールで先制。キャルヴァート＝ルーウィンの2点（34分・45+1分）、59分オカフォーで4-1。3位まで上がる。※2点目を誰の得点とするかは、記録によって分かれている（Wikipedia・ニューカッスル公式はキャルヴァート＝ルーウィン、ESPN はボーグル）。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DdSA_Gvi2BB/",
    "https://www.instagram.com/p/DdTwbakiHv6/"
   ],
   "thumb": "img/leeds/DdSA_Gvi2BB.jpg"
  },
  {
   "id": "leeds-2627-07",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-09-20",
   "time": "23:54",
   "title": "パレスとスコアレスドロー",
   "text": "PL 第5節（ホーム）クリスタル・パレス戦 0-0\n\nホームで0-0。パレスのゴールはVARでオフサイドの判定で取り消し。田中碧は先発して67分まで、シュート2本。5位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/Ddg2KUXCYh_/",
    "https://www.instagram.com/p/DdhXYAKCHnb/"
   ],
   "thumb": "img/leeds/Ddg2KUXCYh_.jpg"
  },
  {
   "id": "leeds-2627-08",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-10-10",
   "time": "22:26",
   "title": "アーセナルに逆転負け、今季リーグ初黒星",
   "text": "PL 第6節（アウェー）アーセナル戦 1-2\n\nエミレーツで55分にジャスティンが先制。62分カラフィオーリ、70分ブルーノ・ギマランイスに決められて1-2。リーグで初めての負け。田中碧は先発して71分まで。7位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DeUMCAKitWy/"
   ],
   "thumb": "img/leeds/DeUMCAKitWy.jpg"
  },
  {
   "id": "leeds-2627-09",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-10-18",
   "time": "23:57",
   "title": "マンUと1-1",
   "text": "PL 第7節（ホーム）マンチェスター・ユナイテッド戦 1-1\n\n35分にエンベウモに先制されて、後半51分にキャルヴァート＝ルーウィンが同点。観客は今季最多の36,983人。田中碧は先発して81分まで。7位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/Deo8y_WizDj/"
   ],
   "thumb": "img/leeds/Deo8y_WizDj.jpg"
  },
  {
   "id": "leeds-2627-10",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-10-26",
   "time": "03:26",
   "title": "サンダーランドと0-0",
   "text": "PL 第8節（アウェー）サンダーランド戦 0-0\n\nスタジアム・オブ・ライトで0-0。田中碧は先発して89分まで。7位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/De7WPMqCbc5/"
   ],
   "thumb": "img/leeds/De7WPMqCbc5.jpg"
  },
  {
   "id": "leeds-2627-11",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-11-01",
   "time": "01:59",
   "title": "ボーンマスに0-2",
   "text": "PL 第9節（アウェー）ボーンマス戦 0-2\n\n31分、トラッフォードのミスからエヴァニウソンに先制される。前半のキャルヴァート＝ルーウィンのゴールは取り消し。90+4分にも決められて0-2。12位に下がる。田中碧は先発して65分まで。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DfKpEZLiuo5/"
   ],
   "thumb": "img/leeds/DfKpEZLiuo5.jpg"
  },
  {
   "id": "leeds-2627-12",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-11-07",
   "time": "23:48",
   "title": "スパーズに1-0、5試合ぶりの勝ち",
   "text": "PL 第10節（ホーム）トッテナム戦 1-0\n\n79分にオカフォーが決めて1-0。5試合勝ちなしを止める。田中碧は先発して77分まで。9位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DfcbpsWC_R9/",
    "https://www.instagram.com/p/DfcfKW_iCtV/"
   ],
   "thumb": "img/leeds/DfcbpsWC_R9.jpg"
  },
  {
   "id": "leeds-2627-13",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-11-22",
   "time": "02:53",
   "title": "チェルシーに4-1で逆転勝ち",
   "text": "PL 第11節（アウェー）チェルシー戦 4-1\n\n25分に先制されてから、オカフォー2点（28分・59分）、53分キャルヴァート＝ルーウィンのPK、90+1分アーロンソンで4-1。チェルシー相手の10試合勝ちなしを止める。田中碧は先発して86分まで。7位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DgAz8G-Cvf2/",
    "https://www.instagram.com/p/DgA7kySCUrj/"
   ],
   "thumb": "img/leeds/DgAz8G-Cvf2.jpg"
  },
  {
   "id": "leeds-2627-14",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-11-29",
   "time": "02:24",
   "title": "コベントリーに3-0",
   "text": "PL 第12節（ホーム）コベントリー戦 3-0\n\n40分キャルヴァート＝ルーウィン、ロングスタッフが45分と66分で3-0。11月はリーグ3戦3勝で、ファルケ監督が11月の月間最優秀監督に。田中碧は先発して70分まで。7位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DgSyMMOiE2x/",
    "https://www.instagram.com/p/DgS7WIEiZ4E/"
   ],
   "thumb": "img/leeds/DgSyMMOiE2x.jpg"
  },
  {
   "id": "leeds-2627-15",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-12-03",
   "time": "06:25",
   "title": "シティに0-2",
   "text": "PL 第13節（アウェー）マンチェスター・シティ戦 0-2\n\nミッドウィークのエティハド。28分エンソ・フェルナンデス、40分ハーランドで0-2。ファルケはハーフタイムに3人交代。田中碧は前半まで。7位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/Dgdg7b8CiM-/"
   ],
   "thumb": "img/leeds/Dgdg7b8CiM-.jpg"
  },
  {
   "id": "leeds-2627-16",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-12-06",
   "time": "00:09",
   "title": "イプスウィッチに2-1、終了間際の勝ち越し",
   "text": "PL 第14節（ホーム）イプスウィッチ戦 2-1\n\n4分にキャルヴァート＝ルーウィンが先制、68分に追いつかれて、90+1分にまたキャルヴァート＝ルーウィン（アシストはヌメチャ）。田中碧は先発して76分まで。5位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DgmtswZikqX/",
    "https://www.instagram.com/p/DgkkUaduX1N/"
   ],
   "thumb": "img/leeds/DgmtswZikqX.jpg"
  },
  {
   "id": "leeds-2627-17",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-12-13",
   "time": "01:56",
   "title": "アンフィールドで0-0",
   "text": "PL 第15節（アウェー）リバプール戦 0-0\n\nアウェーで無失点の0-0。71分のキャルヴァート＝ルーウィンのヘディングは枠の外。田中碧は先発して80分まで、シュート2本。7位。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/Dg2yIlOC6ju/"
   ],
   "thumb": "img/leeds/Dg2yIlOC6ju.jpg"
  },
  {
   "id": "leeds-2627-18",
   "channel": "premier",
   "series": "pl-leeds",
   "date": "2026-12-20",
   "time": "02:06",
   "title": "フラムに3-0、5位で年内のホーム最終戦",
   "text": "PL 第16節（ホーム）フラム戦 3-0\n\n45+3分にフラムのロビンソンが2枚目のイエローで退場。終盤、78分と90+2分のキャルヴァート＝ルーウィン、86分のジェームズで3-0。2026年のホーム最後の試合で、5位に戻る。田中碧は先発して62分まで。\n\n写真：Leeds United 公式 Instagram（@leedsunited）",
   "embeds": [
    "https://www.instagram.com/p/DhI02t7iqfE/"
   ],
   "thumb": "img/leeds/DhI02t7iqfE.jpg"
  }
 ]
};
