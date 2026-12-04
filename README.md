# sales-compare（営業実績比較・分析アプリ）

## アプリ概要
Next.jsとSupabaseを用いて開発した、営業実績の比較・分析およびKPI管理を行うWebアプリです。

## サイトイメージ
![アプリ画面](https://github.com/Takimidxgs/sales-compare/blob/b5e91001c00de2f2eb566652271f76e5a7d85f3f/docs/%E3%82%A2%E3%83%97%E3%83%AA%E3%81%AE%E7%94%BB%E9%9D%A2.png)

## サイトURL
https://sales-compare-vcr2.vercel.app/
## 使用技術

- フロント／バック：Next.js（React）
 - DB：PostgreSQL（Supabase）
 - インフラ：Vercel
 - バージョン管理：Git／GitHub
 - 開発環境：VS Code

## 設計ドキュメント

[要件定義・基本設計・詳細設計の一覧Googleスプレッドシート](https://docs.google.com/spreadsheets/d/1f98LyyThxz8Lo4cLkjOMGDhR4gVKdgV4WZU53WO46lM/edit?gid=649127913#gid=649127913)

詳細設計時のワイヤーフレーム、ER図、ワークフロー図の画像はdocsディレクトリに格納しています。（[こちらからアクセス](ここにdocsディレクトリのURLを入れる)）

## 機能一覧

・-ログイン・権限管理機能
・ダッシュボード（KPIサマリー）表示機能
・営業実績比較・分析機能
・指標・目標達成率 自動計算処理
・営業データ画面入力（登録・更新・削除）機能
