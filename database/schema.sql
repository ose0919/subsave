-- ============================================================
-- SubSave (구독구조대) - Database Schema DDL
-- RDBMS: MySQL 8.0+
-- ============================================================

CREATE DATABASE IF NOT EXISTS subsave
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE subsave;

-- -----------------------------------------------------------
-- 2.1 USERS: 가입 유저 계정 정보
-- -----------------------------------------------------------
CREATE TABLE USERS (
    user_id         VARCHAR(36)     NOT NULL COMMENT 'UUID v4',
    email           VARCHAR(100)    NOT NULL COMMENT '로그인 이메일',
    nickname        VARCHAR(50)     NOT NULL COMMENT '서비스 닉네임',
    password_hash   VARCHAR(255)    NULL     COMMENT '암호화 비밀번호 (소셜 가입 시 NULL)',
    sns_type        VARCHAR(20)     NOT NULL DEFAULT 'LOCAL' COMMENT '가입 채널: LOCAL, KAKAO, GOOGLE',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT PK_USERS PRIMARY KEY (user_id),
    CONSTRAINT UK_USERS_EMAIL UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='사용자 계정';

-- -----------------------------------------------------------
-- 2.2 USER_SETTINGS: 유저별 알림 및 환경설정 (1:1)
-- -----------------------------------------------------------
CREATE TABLE USER_SETTINGS (
    user_id             VARCHAR(36)     NOT NULL,
    push_enabled        BOOLEAN         NOT NULL DEFAULT TRUE  COMMENT '앱 푸시 수신 여부',
    kakaotalk_enabled   BOOLEAN         NOT NULL DEFAULT FALSE COMMENT '카카오 알림톡 수신 여부',
    email_enabled       BOOLEAN         NOT NULL DEFAULT FALSE COMMENT '이메일 알림 수신 여부',
    reminder_d3         BOOLEAN         NOT NULL DEFAULT TRUE  COMMENT '결제 3일 전 리마인더',
    reminder_d1         BOOLEAN         NOT NULL DEFAULT TRUE  COMMENT '결제 1일 전 리마인더',
    reminder_d0         BOOLEAN         NOT NULL DEFAULT TRUE  COMMENT '결제 당일 리마인더',
    check_in_day        VARCHAR(3)      NOT NULL DEFAULT 'SUN' COMMENT '체크인 요일 (MON~SUN)',
    check_in_time       TIME            NOT NULL DEFAULT '20:00:00' COMMENT '체크인 발송 시각',
    updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT PK_USER_SETTINGS PRIMARY KEY (user_id),
    CONSTRAINT FK_USER_SETTINGS_USER FOREIGN KEY (user_id) REFERENCES USERS(user_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='사용자 알림 및 환경설정';

-- -----------------------------------------------------------
-- 2.3 SUBSCRIPTION_PRESETS: 공식 구독 서비스 프리셋
-- -----------------------------------------------------------
CREATE TABLE SUBSCRIPTION_PRESETS (
    preset_id           INT             NOT NULL AUTO_INCREMENT,
    brand_name          VARCHAR(100)    NOT NULL COMMENT '브랜드명 (예: Netflix)',
    price_tiers         JSON            NOT NULL COMMENT '가격 요금제 배열',
    category_tag        VARCHAR(30)     NOT NULL COMMENT 'OTT / MUSIC / BOOK / WORK / SHOPPING / LIFE',
    brand_logo_svg      TEXT            NOT NULL COMMENT 'SVG 로고 데이터',
    cancellation_url    VARCHAR(255)    NOT NULL COMMENT '공식 해지 페이지 URL',
    CONSTRAINT PK_PRESETS PRIMARY KEY (preset_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='공식 구독 서비스 프리셋';

-- -----------------------------------------------------------
-- 2.4 USER_SUBSCRIPTIONS: 사용자 등록 구독 목록
-- -----------------------------------------------------------
CREATE TABLE USER_SUBSCRIPTIONS (
    subscription_id         VARCHAR(36)     NOT NULL COMMENT 'UUID v4',
    user_id                 VARCHAR(36)     NOT NULL,
    preset_id               INT             NULL     COMMENT '프리셋 ID (직접 입력 시 NULL)',
    custom_name             VARCHAR(100)    NOT NULL COMMENT '사용자 설정 구독명',
    category                VARCHAR(30)     NOT NULL COMMENT 'OTT / MUSIC / SHOPPING / LIFE / CUSTOM',
    payment_amount          DECIMAL(12,2)   NOT NULL COMMENT '주기당 결제 금액',
    currency                VARCHAR(3)      NOT NULL DEFAULT 'KRW' COMMENT '통화 코드',
    billing_cycle           VARCHAR(10)     NOT NULL COMMENT 'MONTHLY / WEEKLY / YEARLY',
    first_billing_date      DATE            NOT NULL COMMENT '최초 결제일',
    next_billing_date       DATE            NOT NULL COMMENT '다음 결제일 (F-01, F-05 핵심)',
    payment_method          VARCHAR(50)     NULL     COMMENT '결제 수단',
    is_notification_enabled BOOLEAN         NOT NULL DEFAULT TRUE COMMENT '개별 알림 토글',
    last_checked_date       DATE            NULL     COMMENT '마지막 사용 체크 날짜',
    current_cycle_used      BOOLEAN         NOT NULL DEFAULT FALSE COMMENT '현재 주기 사용 여부 (F-02-03 핵심)',
    created_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT PK_USER_SUBS PRIMARY KEY (subscription_id),
    CONSTRAINT FK_USER_SUBS_USER FOREIGN KEY (user_id) REFERENCES USERS(user_id)
        ON DELETE CASCADE,
    CONSTRAINT FK_USER_SUBS_PRESET FOREIGN KEY (preset_id) REFERENCES SUBSCRIPTION_PRESETS(preset_id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='사용자 등록 구독';

CREATE INDEX IDX_USER_SUBS_NEXT_BILL ON USER_SUBSCRIPTIONS(next_billing_date);
CREATE INDEX IDX_USER_SUBS_USER_ID ON USER_SUBSCRIPTIONS(user_id);

-- -----------------------------------------------------------
-- 2.5 SUBSCRIPTION_LOGS: 구독 사용 히스토리 로그
-- -----------------------------------------------------------
CREATE TABLE SUBSCRIPTION_LOGS (
    log_id              BIGINT          NOT NULL AUTO_INCREMENT,
    subscription_id     VARCHAR(36)     NOT NULL,
    checked_date        DATE            NOT NULL COMMENT '체크한 날짜',
    used_in_cycle       BOOLEAN         NOT NULL COMMENT '사용 완료 여부',
    created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT PK_SUB_LOGS PRIMARY KEY (log_id),
    CONSTRAINT FK_SUB_LOGS_SUB FOREIGN KEY (subscription_id) REFERENCES USER_SUBSCRIPTIONS(subscription_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='구독 사용 이력';

CREATE INDEX IDX_SUB_LOGS_SUB_ID ON SUBSCRIPTION_LOGS(subscription_id);
CREATE INDEX IDX_SUB_LOGS_DATE ON SUBSCRIPTION_LOGS(checked_date);

-- -----------------------------------------------------------
-- 2.6 NOTIFICATION_QUEUE: 알림 대기열 및 이력
-- -----------------------------------------------------------
CREATE TABLE NOTIFICATION_QUEUE (
    notification_id     BIGINT          NOT NULL AUTO_INCREMENT,
    user_id             VARCHAR(36)     NOT NULL,
    subscription_id     VARCHAR(36)     NOT NULL,
    notification_type   VARCHAR(20)     NOT NULL COMMENT 'D-3 / D-1 / D-DAY / CHECK_IN',
    send_channel        VARCHAR(10)     NOT NULL COMMENT 'PUSH / KAKAO / EMAIL',
    target_datetime     DATETIME        NOT NULL COMMENT '발송 예약 시각',
    status              VARCHAR(15)     NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING / SENT / FAILED',
    sent_at             DATETIME        NULL     COMMENT '실제 발송 완료 시각',
    CONSTRAINT PK_NOTIF_QUEUE PRIMARY KEY (notification_id),
    CONSTRAINT FK_NOTIF_QUEUE_USER FOREIGN KEY (user_id) REFERENCES USERS(user_id)
        ON DELETE CASCADE,
    CONSTRAINT FK_NOTIF_QUEUE_SUB FOREIGN KEY (subscription_id) REFERENCES USER_SUBSCRIPTIONS(subscription_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='알림 대기열';

CREATE INDEX IDX_NOTIF_QUEUE_STATUS ON NOTIFICATION_QUEUE(status, target_datetime);
CREATE INDEX IDX_NOTIF_QUEUE_USER ON NOTIFICATION_QUEUE(user_id);
