<template>
  <div class="data-table">
    <table>
      <thead>
        <tr>
          <th v-for="col in columns" :key="col">{{ col }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in data" :key="index">
          <td v-for="(val, key) in row" :key="key">{{ val }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
export default {
  props: {
    columns: { type: Array, required: true }, // 表格列名
    data: { type: Array, required: true }     // 表格数据
  }
};
</script>

<style scoped>
.data-table {
  width: 100%;
  height: 100%;
  overflow-y: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  color: #fff;
}
th, td {
  padding: 8px 12px;
  border: 1px solid #374151;
  text-align: center;
}
th {
  background: #1E3A8A;
  color: #60A5FA;
}
tr:nth-child(even) {
  background: rgba(30, 58, 138, 0.3);
}
tr:hover {
  background: rgba(30, 58, 138, 0.6);
}
</style>