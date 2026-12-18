# ぶつかりおじさん列伝｜Claude引き継ぎ

このZIPは、限定試遊版で動作を確認した **v78（2026-12-17 JST）** のゲーム一式です。スクリーンショットから作り直さず、同梱の `game/` をそのまま出発点にしてください。実セーブや公開用の認証情報は含みません。

## 読む順番

1. **`CLAUDE_PROMPT.txt`** — Claudeに最初に読ませる短い指示。
2. **このREADME** — 起動方法と、変更箇所を探すための地図。
3. **`SPEC_AND_QA.md`** — 変えてはいけない現行仕様、既知の制約、確認手順。
4. **`ASSET_CREDITS.md`** — 素材の由来と公開時に要確認の項目。原文のクレジット・ライセンスは `game/` に同梱。

## 起動（Mac / PC）

ZIPを解凍し、このREADMEのあるフォルダで以下を実行します。Python 3があればビルドや依存のインストールは不要です。**HTMLを直接ダブルクリックせず、HTTPで開きます。**

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory game
```

ブラウザで **http://127.0.0.1:8000/** を開きます。入口は `game/index.html`。8000番が使用中なら別の番号に替えます。Node.js、npmのビルド、CDN、アカウントは通常起動に不要です。スマホ実機確認はテスト用のHTTPSまたは手元のネットワークで別途行い、この起動手順のために本番へ公開しません。

Macでは `shasum -a 256 -c SHA256SUMS.txt` でゲーム全ファイルの同一性を確認できます。ZIP全体を渡すのが前提です。スマホからの添付でサイズ上限に当たる場合はPCから渡してください。

## 入口からの地図

| やりたいこと | まず読むファイル（すべて `game/` 内） |
| --- | --- |
| 起動と画面の流れ | `index.html` → `oji-boot.js` → `game.js`。画面・進行状態は主に `game.js`。 |
| タイトルとロード | `oji-title.js` / `oji-title.css` / `oji-title-layout.js` / `ojisan-loader.js`。縦横別のタイトル用MP4とポスターあり。 |
| 3D・モーション・人物 | `stage.js` / `tank-world.js` / `models.js` / `motion.js`。服・肌・小物は `oji-wardrobe.js`、`oji-appearance.js`、`oji-wearables.js` 周辺。 |
| 対戦・スキル・大会 | `game.js` / `combat-skills.js` / `skill-catalog.js` / `ability-art.js` / `combat-fx.js`。大会は `league.js`、`league4.js`、`league-mix.js`、`board-ui.js`、`sl-underground.js`。 |
| ガチャ・名鑑・カード | `scout.js` / `scout-sell.js` / `sl-pack.js` / `sl-deal.js` / `sl-card-art.js` / `sl-print.js`。PCの対戦カードは `oji-pc-versus.css` と `stage.js` / `game.js`。 |
| おじリウム・用品店 | `oji-room-play.js` / `oji-room-edit.js` / `oji-room-size.js` / `oji-room-coin.js`、`oji-shop-runtime.js` / `oji-shop-store.js` / `oji-catalog.js` / `oji-shop-manifest.js`。`shop-thumbs/` と `room-floors/` は実行素材。 |
| 設定・メニュー・セーブ | `oji-options.js` / `oji-v53-settings.js` / `oji-chrome.js` / `oji-drawer.js` / `oji-save-data.js`。作品のゲーム内仕様は `oji-game-tips.js` も参照。 |
| 音・決着演出 | `arena-audio.js` / `oji-ui-audio.js` / `oji-ui-feedback.js` / `room-voice.js` / `sl-score.js` / `oji-finish.js`。BGMは `sl-*.mp3`。 |

クラシックなscriptタグ間で名前と読み込み順を共有する静的アプリです。ファイルの分割や書き換えは可能ですが、最初は読み込み順・相対パス・既存IDを維持し、依頼された箇所だけ変更してください。JS容量を変えたら `index.html` の `data-oji-boot`（対象ファイルのUTF-8バイト数）と `data-boot-total` の合計を同期します。スナップショットそのものは変更していません。
