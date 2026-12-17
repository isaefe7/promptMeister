# Parola sıfırlama isteklerini kontrol etme

Supabase query_logs aracında son 24 saat için aşağıdaki ClickHouse sorgusunu çalıştırın. Postgres SQL Editor için uygun değildir.

```sql
SELECT log_attributes['response.status_code'] AS http_status, count() AS requests
FROM logs
WHERE source = 'edge_logs'
  AND log_attributes['request.path'] = '/auth/v1/recover'
  AND log_attributes['request.method'] = 'POST'
  AND log_attributes['response.status_code'] != ''
GROUP BY http_status
ORDER BY http_status
```

- 2xx yanıtı isteğin işlendiğini gösterir. Teslimatı doğrulamak için Resend gönderim kaydındaki durumu kontrol edin.
- 429 için istek sınırlarını inceleyin. 5xx için aynı zaman aralığındaki Auth ve SMTP hatalarını inceleyin.
- Resend tarafında delayed, bounced, failed ve suppressed durumlarını kontrol edin. Teslim edilmiş e-posta spam klasörüne düşebilir.
- Raporlara e-posta adresi, sıfırlama bağlantısı veya ileti içeriği eklemeyin.

## Yayın ayarları

Supabase Authentication içindeki Reset Password şablonuna `supabase/templates/reset-password.html` içeriğini uygulayın. Konu önerisi **Prompt Meister | Parola sıfırlama / Password reset**. Türkçe sürüm `https://prompt-meister.com/tr/sifre-yenile/` dönüş adresiyle seçilir. İngilizce adres `https://prompt-meister.com/en/reset-password/` olmalıdır.

Bağlı hesaplar için Manual Linking ve ilgili OAuth sağlayıcıları etkin olmalıdır. Dönüş için mevcut `/tr/` ve `/en/` adresleri kullanılır. Kullanıcı kendi hesabına bağlanır, farklı iki Prompt Meister hesabı birleştirilmez.
