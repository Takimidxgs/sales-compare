# sales-compare（営業実績比較・分析アプリ）

## アプリ概要

Next.jsとSupabaseを用いて開発した、営業実績の比較・分析およびKPI管理を行うWebアプリです。

## サイトイメージ

![サイトイメージ](https://github.com/Takimidxgs/sales-compare/blob/6d26477062c7003ada083687b430292a63b3a134/docs/%E3%83%A1%E3%82%A4%E3%83%B3%E3%82%A2%E3%83%97%E3%83%AA%E7%94%BB%E9%9D%A2.png)

## サイトURL
https://sales-compare-vcr2.vercel.app/

※ ログイン不要でそのままダッシュボードの閲覧や、画面上の「＋ データ管理」ボタンから営業データの登録・編集をお試しいただけます。


## 使用技術

* フロント／バック：Next.js（React）
* DB：PostgreSQL（Supabase）
* インフラ：Vercel
* バージョン管理：Git／GitHub
* CI／CD：GitHub Actions（[実行結果はこちら](https://github.com/Takimidxgs/sales-compare/actions)）
* 検証・デバッグツール：Chrome DevTools
* 開発環境：VS Code

## 利用した生成AIツールと用途

* **v0**：UIデザインおよびフロントエンドのベースコード作成
* **GitHub Copilot**：コーディング時のコード補完・リファクタリング
* **ChatGPT / Gemini**：基本設計・テスト設計の壁打ち、エラー調査

## 設計・テスト・改善ドキュメント

* [要件定義・基本設計・詳細設計の一覧Googleスプレッドシート](https://docs.google.com/spreadsheets/d/1f98LyyThxz8Lo4cLkjOMGDhR4gVKdgV4WZU53WO46lM/edit?usp=sharing)
* [テスト・修正の設計及び実施書](https://docs.google.com/spreadsheets/d/1AtNs4MBTzG9ui1ry1Jz1TrjFQE4XnhKuHRvk_e3mDlE/edit?usp=sharing)
* [アプリの改善案](https://docs.google.com/spreadsheets/d/1bkQc7e6zN7QxmXqbks_zxKp0kJKDaAH4oXsTnGPO308/edit?usp=sharing)

詳細設計時のワイヤーフレーム、ER図、ワークフロー図の画像はdocsディレクトリに格納しています。（[こちらからアクセス](https://github.com/Takimidxgs/sales-compare/tree/f80788f18f3ba25d3e8fab7268db42f9f6649882/docs)）

## 機能一覧

* ログイン・権限管理機能
* ダッシュボード（KPIサマリー）表示機能
* 営業実績比較・分析機能
* 指標・目標達成率 自動計算処理
* 営業データ画面入力（登録・更新・削除）機能
