<template>
  <h1>Hello World</h1>
  <div>测试字体，确认字体样式是否正常</div>
  <button @click="show()">问候</button>

  <el-dialog v-model="state.show" title="测试弹窗">
    <span>{{ state.hello }}</span>
    <template #footer>
      <el-button @click="state.show = false">取消</el-button>
      <el-button type="primary" @click="state.show = false">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
  import { reactive } from 'vue'

  const state = reactive({
    hello: '',
    show: false,
  })

  const show = async () => {
    state.hello = await native.hello()
    state.show = true
  }
</script>
