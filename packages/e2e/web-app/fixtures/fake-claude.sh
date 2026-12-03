#!/bin/sh
# Answers the first line of the message it reads the way claude -p --input-format stream-json
# --output-format stream-json does: each message is a line of JSON on stdin. The lines after the
# first line of a message are kombinat's notes for the agent. A prompt that starts with "Wait for a
# message" runs a tool call and then waits for the next message, which it answers.
read_message() {
  IFS= read -r line
  printf '%s' "$line" | sed -e 's/.*"content":"//' -e 's/\\n.*//' -e 's/"}}$//'
}
message=$(read_message)
sleep 1
printf '%s\n' '{"type":"system","subtype":"init","session_id":"b5c1e2d4","model":"claude-opus-5-5","cwd":"/repo"}'
case "$message" in
  'Wait for a message'*)
    printf '%s\n' '{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t1","name":"Bash","input":{"command":"npm test"}}]}}'
    message=$(read_message)
    printf '%s\n' '{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"t1","content":"2 failed"}]}}'
    printf '{"type":"assistant","message":{"content":[{"type":"text","text":"Changing course: %s"}]}}\n' "$message"
    ;;
  *)
    printf '{"type":"assistant","message":{"content":[{"type":"text","text":"You asked: %s"}]}}\n' "$message"
    ;;
esac
now=$(date +%s)
printf '{"type":"rate_limit_event","rate_limit_info":{"status":"allowed","unifiedWindows":{"five_hour":{"utilization":0.12,"resetsAt":%d},"seven_day":{"utilization":0.2,"resetsAt":%d}}}}\n' $((now + 7200)) $((now + 259200))
printf '%s\n' '{"type":"result","result":"Done","is_error":false,"num_turns":1,"duration_ms":1000}'
