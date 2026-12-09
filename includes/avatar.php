<?php
/**
 * プロフィール画像（アバター）のアップロード
 *
 * 安全対策:
 *  - 拡張子ではなく「ファイルの中身」で画像かどうかを判定する（偽装対策）
 *  - サイズ上限
 *  - ファイル名はランダムに付け直す（元のファイル名は使わない）
 *  - 保存先 uploads/ では PHP などのスクリプトを実行させない（uploads/.htaccess）
 */

const AVATAR_DIR       = 'uploads/';
const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2MB
const AVATAR_TYPES     = [                // 中身の種類 => 保存する拡張子
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/gif'  => 'gif',
    'image/webp' => 'webp',
];

/**
 * アップロードされた画像を保存する
 * @return array{0:?string, 1:?string} [保存したパス, エラーメッセージ]
 */
function save_avatar_upload(array $file): array
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
        return [null, '画像のアップロードに失敗しました。'];
    }
    if ($file['size'] > AVATAR_MAX_BYTES) {
        return [null, '画像は2MB以下にしてください。'];
    }

    // ファイルの中身から種類を判定（拡張子やブラウザの申告は信用しない）
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!isset(AVATAR_TYPES[$mime]) || @getimagesize($file['tmp_name']) === false) {
        return [null, 'jpg, png, gif, webp の画像のみアップロードできます。'];
    }

    $dir = __DIR__ . '/../' . AVATAR_DIR;
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $name = bin2hex(random_bytes(16)) . '.' . AVATAR_TYPES[$mime];
    if (!move_uploaded_file($file['tmp_name'], $dir . $name)) {
        return [null, '画像の保存に失敗しました。'];
    }
    return [AVATAR_DIR . $name, null];
}

/** 不要になったアバター画像を削除する（uploads/ 内のファイルだけ） */
function delete_avatar_file(?string $path): void
{
    if ($path && preg_match('#^uploads/[a-f0-9]+\.(jpg|png|gif|webp)$#', $path)) {
        $file = __DIR__ . '/../' . $path;
        if (is_file($file)) {
            unlink($file);
        }
    }
}
