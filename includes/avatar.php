<?php
/**
 * プロフィール画像（アバター）のアップロード
 *
 * 安全対策:
 *  - 拡張子ではなく「ファイルの中身」で画像かどうかを判定する（偽装対策）
 *  - サイズ上限
 *  - ファイル名はランダムに付け直す（元のファイル名は使わない）
 *  - 保存先 uploads/ では PHP などのスクリプトを実行させない（uploads/.htaccess）
 *  - 受け取った画像はそのまま保存せず、描き直して新しい画像として保存する
 *      → スマホ写真に入っている撮影場所（GPS）などの情報（Exif）が消える
 *      → 画像の中に紛れ込ませた余計なデータも消える
 *      → 256×256 に縮めるので容量も小さくなる
 */

const AVATAR_DIR       = 'uploads/';
const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2MB
const AVATAR_SIZE      = 256;             // 保存する大きさ（正方形）
const AVATAR_MAX_PIXELS = 20_000_000;     // 縦×横の上限（巨大な画像でサーバーのメモリを使い切らせない）
const AVATAR_TYPES     = [                // 受け付ける中身の種類 => 読み込む関数
    'image/jpeg' => 'imagecreatefromjpeg',
    'image/png'  => 'imagecreatefrompng',
    'image/gif'  => 'imagecreatefromgif',
    'image/webp' => 'imagecreatefromwebp',
];

/** 画像を設定していない人に出すロボットの数（tools/generate-images.js で作った数と合わせる） */
const AVATAR_ROBOT_COUNT = 350;

/**
 * 画像を設定していないユーザーのロボット画像
 * ユーザー番号で決めるので、同じ人はいつ見ても同じロボットになる。
 * （外部サービスで作ると、ユーザー名が外に送られてしまうので自前の画像を使う）
 */
function default_avatar(?int $userId): string
{
    $n = ($userId ?? 0) % AVATAR_ROBOT_COUNT;
    return sprintf('images/avatars/robot-%03d.svg', $n + 1);
}

/** 表示するアイコン：自分で設定した画像があればそれ、なければロボット */
function avatar_url(?string $avatarPath, ?int $userId): string
{
    return $avatarPath ?: default_avatar($userId);
}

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
    $info = @getimagesize($file['tmp_name']);
    if (!isset(AVATAR_TYPES[$mime]) || $info === false) {
        return [null, 'jpg, png, gif, webp の画像のみアップロードできます。'];
    }
    // ファイルは小さくても、縦横がとても大きい画像（展開すると巨大になる）は断る
    if ($info[0] * $info[1] > AVATAR_MAX_PIXELS) {
        return [null, '画像の縦横が大きすぎます。'];
    }

    // 描き直しには PHP の GD 機能が必要（php.ini の extension=gd）
    if (!function_exists('imagewebp')) {
        error_log('avatar upload: GD extension is not enabled');
        return [null, '現在、画像のアップロードは利用できません。'];
    }

    // 読み込む（壊れた画像ならここで失敗する）
    $src = @(AVATAR_TYPES[$mime])($file['tmp_name']);
    if ($src === false) {
        return [null, '画像を読み込めませんでした。'];
    }
    if ($mime === 'image/jpeg') {
        $src = fix_photo_orientation($src, $file['tmp_name']);
    }

    // 真ん中を正方形に切り抜いて、256×256 に描き直す（Exif などの情報はここで消える）
    $dst = make_square_avatar($src, AVATAR_SIZE);

    $dir = __DIR__ . '/../' . AVATAR_DIR;
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    // 保存はすべて WebP（透明も扱えて、容量が小さい）
    $name = bin2hex(random_bytes(16)) . '.webp';
    $saved = imagewebp($dst, $dir . $name, 85);
    if (!$saved) {
        return [null, '画像の保存に失敗しました。'];
    }
    return [AVATAR_DIR . $name, null];
}

/**
 * スマホ写真の向きを直す
 * スマホは「表示するときに90度回してね」という指示を Exif に書いて保存することがある。
 * Exif を消すとその指示も消えて横向きになってしまうので、先に画像そのものを回しておく。
 */
function fix_photo_orientation(GdImage $img, string $path): GdImage
{
    $orientation = function_exists('exif_read_data')
        ? (int)(@exif_read_data($path)['Orientation'] ?? 1)
        : 1;

    // 2,4,5,7 は「鏡に映したように左右反転」も入っている
    if (in_array($orientation, [2, 4, 5, 7], true)) {
        imageflip($img, IMG_FLIP_HORIZONTAL);
    }
    // imagerotate はプラスが反時計回り（反転したあとに回すので 5 と 7 は 6・8 と逆向きになる）
    $angle = match ($orientation) {
        3, 4 => 180,
        6, 7 => -90,  // 時計回りに90度
        5, 8 => 90,   // 反時計回りに90度
        default => 0,
    };
    if ($angle !== 0) {
        $rotated = imagerotate($img, $angle, 0);
        if ($rotated !== false) {
            // 元の画像は使わなくなるので、回した画像に入れ替える
            $img = $rotated;
        }
    }
    return $img;
}

/** 画像の真ん中を正方形に切り抜いて、size×size の新しい画像に描き直す */
function make_square_avatar(GdImage $src, int $size): GdImage
{
    $w = imagesx($src);
    $h = imagesy($src);
    $side = min($w, $h);

    $dst = imagecreatetruecolor($size, $size);
    // 透明な部分（PNG など）を透明のまま残す
    imagealphablending($dst, false);
    imagesavealpha($dst, true);
    imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));

    imagecopyresampled($dst, $src, 0, 0, intdiv($w - $side, 2), intdiv($h - $side, 2), $size, $size, $side, $side);
    return $dst;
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
