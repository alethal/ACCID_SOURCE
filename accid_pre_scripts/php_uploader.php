<?php
// upload.php (put on target server)
$token = 'your-secret-key-here';

if ($_POST['token'] !== $token) die('nope');

$file = $_FILES['file'];
$path = '/var/www/assets/' . basename($file['name']);
move_uploaded_file($file['tmp_name'], $path);

echo json_encode(['url' => 'https://yoursite.com/assets/' . basename($file['name'])]);
?>