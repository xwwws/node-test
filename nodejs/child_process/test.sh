#!/bin/bash

echo '开始'

mkdir test

cd ./test

# >输出到文件，内部双引号需要转义 \""
echo  "console.log(\"testxxx\")" > test.js


node test.js

echo "结束"
