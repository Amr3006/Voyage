"""Run python3 tools/verification/check_api_examples.py from the repository root.

Requires PyYAML and jsonschema with format checks. Validate every JSON block
in the domain contracts against its OpenAPI request or response schema.
Skip no blocks silently. This checks example shapes, not live HTTP behaviour.
"""
import json
import re
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator

root = Path("docs/03-api")
spec = yaml.safe_load((root / "openapi.yaml").read_text())
operations = {
    op["operationId"]: op
    for path in spec["paths"].values()
    for op in path.values()
    if isinstance(op, dict) and "operationId" in op
}
count = 0
errors = []
for file in sorted(root.glob("API_Contract_*.md")):
    text = file.read_text()
    for block in re.finditer(r"^```json\s*\n(.*?)^```", text, re.M | re.S):
        count += 1
        before = text[:block.start()].rstrip()
        name = before.rsplit("\n## ", 1)[-1].splitlines()[0]
        label = before.splitlines()[-1]
        where = f"{file.name}:{before.count(chr(10)) + 3} {name}"
        op = operations[name]
        if "Request body" in label:
            payload = op["requestBody"]
        elif match := re.search(r"Response (\d+)", label):
            payload = op["responses"][match[1]]
        else:
            raise ValueError(f"{where} has no request or response label")
        schema = payload["content"]["application/json"]["schema"]
        validator = Draft202012Validator(
            {"components": spec["components"], "allOf": [schema]},
            format_checker=Draft202012Validator.FORMAT_CHECKER,
        )
        for issue in validator.iter_errors(json.loads(block[1])):
            errors.append(f"{where} {issue.json_path}: {issue.message}")
if errors or not count:
    raise SystemExit("\n".join(errors) or "No JSON examples found")
print(f"{count} JSON examples passed")
