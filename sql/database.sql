# 创建数据库
# CREATE DATABASE IF NOT EXISTS `project_test`
# DEFAULT CHARACTER SET `utf8mb4`

# 操作数据表


use project_test;

create table if not exists `user`
(
    `id`          int(11)      not null auto_increment primary key comment '用户ID',
    `name`        varchar(100) not null comment '用户名称',
    `age`         int comment '用户年龄',
    `sex`         int comment '用户性别',
    `address`     varchar(255) comment '用户地址',
    `create_time` timestamp default current_timestamp comment '创建时间',
    `update_time` timestamp default current_timestamp on update current_timestamp comment '更新时间'
) DEFAULT CHARACTER SET `utf8mb4`;


insert into `user` (`name`, `age`, `sex`, `address`) values
('张三', 18, 1, '中国'),
('李四', 19, 0, '美国'),
('王五', 20, 1, '英国'),
('赵六', 21, 0, '日本'),
('孙七', 22, 1, '法国'),
('周八', 23, 0, '德国');

update `user` set `name` = '张三_11', `age` = 60 where `id` = 1;


delete from `user` where `name` = '周八';

select * from `user`;
