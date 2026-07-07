-- ============================================================
-- SubSave (구독구조대) - Core Business Queries
-- ============================================================

-- -----------------------------------------------------------
-- 3.1 다음 결제일 갱신 및 사용 주기 토글 리셋 (배치 SQL)
-- 매일 자정(00:00:00) cron batch 실행
-- -----------------------------------------------------------
UPDATE USER_SUBSCRIPTIONS
SET
    next_billing_date = CASE billing_cycle
        WHEN 'MONTHLY'  THEN DATE_ADD(next_billing_date, INTERVAL 1 MONTH)
        WHEN 'WEEKLY'   THEN DATE_ADD(next_billing_date, INTERVAL 1 WEEK)
        WHEN 'YEARLY'   THEN DATE_ADD(next_billing_date, INTERVAL 1 YEAR)
    END,
    current_cycle_used = FALSE,
    updated_at = NOW()
WHERE
    next_billing_date <= CURRENT_DATE()
    AND is_notification_enabled = TRUE;

-- -----------------------------------------------------------
-- 3.2 30일간 미사용 구독 리스트 추출 (F-01-03 경고 배너)
-- -----------------------------------------------------------
SELECT
    us.subscription_id,
    us.custom_name,
    us.payment_amount,
    us.currency,
    us.category,
    DATEDIFF(CURRENT_DATE(), COALESCE(us.last_checked_date, us.created_at)) AS days_idle,
    (us.payment_amount * DATEDIFF(CURRENT_DATE(), COALESCE(us.last_checked_date, us.created_at))) AS waste_score
FROM USER_SUBSCRIPTIONS us
WHERE
    us.user_id = :user_id
    AND us.current_cycle_used = FALSE
    AND (
        us.last_checked_date IS NULL
        OR us.last_checked_date <= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    )
ORDER BY waste_score DESC
LIMIT 1;

-- -----------------------------------------------------------
-- 3.3 다중 채널 결제 리마인더 발송 대상 조회 (F-05-01 배치)
-- -----------------------------------------------------------
SELECT
    u.user_id,
    u.nickname,
    us.subscription_id,
    us.custom_name,
    us.payment_amount,
    us.currency,
    us.next_billing_date,
    DATEDIFF(us.next_billing_date, CURRENT_DATE()) AS d_day,
    us.payment_method
FROM USER_SUBSCRIPTIONS us
JOIN USERS u ON u.user_id = us.user_id
JOIN USER_SETTINGS s ON s.user_id = u.user_id
WHERE
    us.is_notification_enabled = TRUE
    AND us.next_billing_date IN (
        DATE_ADD(CURRENT_DATE(), INTERVAL 3 DAY),
        DATE_ADD(CURRENT_DATE(), INTERVAL 1 DAY),
        CURRENT_DATE()
    )
    AND (
        (DATEDIFF(us.next_billing_date, CURRENT_DATE()) = 3 AND s.reminder_d3 = TRUE)
        OR (DATEDIFF(us.next_billing_date, CURRENT_DATE()) = 1 AND s.reminder_d1 = TRUE)
        OR (DATEDIFF(us.next_billing_date, CURRENT_DATE()) = 0 AND s.reminder_d0 = TRUE)
    );

-- -----------------------------------------------------------
-- 3.4 정기 미사용 체크인 푸시 대상 조회 (F-05-02)
-- -----------------------------------------------------------
SELECT
    u.user_id,
    u.nickname,
    GROUP_CONCAT(us.custom_name SEPARATOR ', ') AS unchecked_services
FROM USERS u
JOIN USER_SETTINGS s ON s.user_id = u.user_id
JOIN USER_SUBSCRIPTIONS us ON us.user_id = u.user_id
WHERE
    s.check_in_day = DAYNAME(CURRENT_DATE())
    AND s.check_in_time <= CURRENT_TIME()
    AND us.current_cycle_used = FALSE
    AND us.is_notification_enabled = TRUE
GROUP BY u.user_id, u.nickname;

-- -----------------------------------------------------------
-- 3.5 카테고리별 월간 지출 집계 (F-04-01 차트용)
-- -----------------------------------------------------------
SELECT
    us.category,
    SUM(us.payment_amount) AS total_amount,
    COUNT(*) AS subscription_count
FROM USER_SUBSCRIPTIONS us
WHERE
    us.user_id = :user_id
    AND us.is_notification_enabled = TRUE
    AND MONTH(us.next_billing_date) = :target_month
    AND YEAR(us.next_billing_date) = :target_year
GROUP BY us.category
ORDER BY total_amount DESC;

-- -----------------------------------------------------------
-- 3.6 사용자별 월별 구독 로그 요약 (F-04-02 가성비 분석용)
-- -----------------------------------------------------------
SELECT
    us.subscription_id,
    us.custom_name,
    us.payment_amount,
    us.currency,
    us.billing_cycle,
    COUNT(sl.log_id) AS usage_count,
    DATEDIFF(
        LAST_DAY(CURRENT_DATE()),
        DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
    ) + 1 AS days_in_month,
    ROUND(
        (COUNT(sl.log_id) / (DATEDIFF(LAST_DAY(CURRENT_DATE()), DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')) + 1)) * 100
    ) AS efficiency_score
FROM USER_SUBSCRIPTIONS us
LEFT JOIN SUBSCRIPTION_LOGS sl ON sl.subscription_id = us.subscription_id
    AND MONTH(sl.checked_date) = MONTH(CURRENT_DATE())
    AND YEAR(sl.checked_date) = YEAR(CURRENT_DATE())
WHERE
    us.user_id = :user_id
    AND us.is_notification_enabled = TRUE
GROUP BY us.subscription_id
ORDER BY efficiency_score ASC;

-- -----------------------------------------------------------
-- 3.7 알림 발송 후 상태 업데이트
-- -----------------------------------------------------------
UPDATE NOTIFICATION_QUEUE
SET
    status = :new_status,
    sent_at = CASE WHEN :new_status = 'SENT' THEN NOW() ELSE NULL END
WHERE
    notification_id = :notification_id;
