# Note WDT

Noteの投稿間隔を「ウォッチドッグタイマー」で見張るページです。
記事を投稿するとタイマーがリセット（キック）され、目標の間隔を超えると赤く「RESET」になります。

- 必要なのはNoteのユーザー名だけです。ログインやパスワードは使いません
- 読み込むのは、Noteが公開しているRSS（最新の記事一覧）だけです
- 設定（ユーザー名・目標の間隔）は、ブラウザの中にだけ保存されます

## 構成

```
index.html              画面（GitHub Pagesで公開）
worker/note-wdt-worker.js  NoteのRSSを中継するCloudflare Worker
```

ブラウザからNoteのRSSを直接読むことはできないため、Cloudflare Workerで中継しています。

## セットアップ

### 1. Workerを用意する

1. Cloudflareのダッシュボードで「Workers & Pages」→「Create」→「Hello World」を作成する
2. 「Edit code」で `worker/note-wdt-worker.js` の中身を貼り付ける
3. `ALLOWED_ORIGINS` の `https://YOUR-NAME.github.io` を、自分のGitHub PagesのURLに書き換えて「Deploy」
4. `https://<Worker名>.<サブドメイン>.workers.dev/?user=<ユーザー名>` を開き、JSONが返ってくることを確かめる

### 2. 画面を公開する

1. `index.html` の `WORKER_URL` を、手順1のWorkerのURLに書き換える
   （書き換えるまではデモデータで表示されます）
2. このリポジトリをGitHubにpushする
3. GitHubのリポジトリで「Settings」→「Pages」→ Branch を `main` / `/(root)` にして保存
4. 数分後、`https://<ユーザー名>.github.io/<リポジトリ名>/` で開けます

`?user=<Noteのユーザー名>` を付けたURLを共有すると、その人のタイマーを直接開けます。

## ローカルで確認する

```
python3 -m http.server 8000
```

`http://localhost:8000` を開きます。Workerの `ALLOWED_ORIGINS` に `http://localhost:8000` が入っていれば、実データでも確認できます。
