// ---------------------------------------------------------------------------
// Forge Engine v1 — External GPU 2B-Model LoRA Training Export Kit
// Builds clean instruction-tuning JSONL from the built-in corpus, component
// catalog, Stack v2 Curated index, and user-saved learned recipes, plus a
// runnable PyTorch / PEFT QLoRA Python script for training on a GPU host.
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------
import { COMPONENT_REGISTRY } from './components.ts';
import { TRAINING_CORPUS } from './corpus.ts';
import { STACK_V2_INDEX } from './stackV2Index.ts';
import { listLearnedRecipes } from './learnedRecipes.ts';

export interface TrainingRecord {
  instruction: string;
  input: string;
  output: string;
  source: 'corpus' | 'component' | 'stack-v2-curated' | 'learned-recipe';
  domain: string;
}

export function getTrainingStats() {
  const recipes = listLearnedRecipes();
  return {
    blueprints: TRAINING_CORPUS.length,
    components: COMPONENT_REGISTRY.length,
    stackV2Patterns: STACK_V2_INDEX.length,
    learnedRecipes: recipes.length,
    totalExamples:
      TRAINING_CORPUS.length +
      COMPONENT_REGISTRY.length +
      STACK_V2_INDEX.length +
      recipes.length,
    targetHardware: 'External CUDA GPU (12GB+ VRAM recommended for 2B QLoRA 4-bit)',
    note: 'Browser/Node containers cannot train a 2B-parameter neural network directly. Export these artifacts to run QLoRA fine-tuning on your own GPU machine.',
  };
}

export function buildTrainingRecords(): TrainingRecord[] {
  const records: TrainingRecord[] = [];

  for (const bp of TRAINING_CORPUS) {
    const out = {
      domain: bp.domain,
      title: bp.title,
      summary: bp.summary,
      routes: bp.routes,
      sqlSchemas: bp.sqlSchemas,
      recommendedComponents: Object.keys(bp.componentWeights).sort(
        (a, b) => (bp.componentWeights[b] || 0) - (bp.componentWeights[a] || 0)
      ),
      recommendedLangs: bp.recommendedLangs,
    };
    records.push({
      instruction: `Plan a production ${bp.domain} application matching: ${bp.keywords.slice(0, 5).join(', ')}.`,
      input: bp.title,
      output: JSON.stringify(out, null, 2),
      source: 'corpus',
      domain: bp.domain,
    });
  }

  for (const comp of COMPONENT_REGISTRY) {
    const renderedSample = comp.files[0]?.render({
      buildId: 'train_sample',
      prompt: comp.summary,
      domainTitle: comp.name,
      routeScope: comp.routes.join(', ') || '/',
    }) || '';
    records.push({
      instruction: `Generate the reusable ${comp.category.toUpperCase()} component "${comp.id}" (${comp.name}).`,
      input: comp.summary,
      output: renderedSample,
      source: 'component',
      domain: comp.category,
    });
  }

  for (const pat of STACK_V2_INDEX) {
    records.push({
      instruction: `Write a clean ${pat.lang.toUpperCase()} reference pattern (${pat.license}) for: ${pat.tags.join(', ')}.`,
      input: `Pattern ID: ${pat.id}`,
      output: pat.snippet,
      source: 'stack-v2-curated',
      domain: pat.lang,
    });
  }

  for (const rec of listLearnedRecipes()) {
    records.push({
      instruction: rec.prompt,
      input: `Domain: ${rec.domain}`,
      output: JSON.stringify(
        {
          domain: rec.domain,
          components: rec.components,
          routes: rec.routes,
          files: rec.files,
        },
        null,
        2
      ),
      source: 'learned-recipe',
      domain: rec.domain,
    });
  }

  return records;
}

export function buildTrainingJsonl(): string {
  return buildTrainingRecords()
    .map((r) => JSON.stringify(r))
    .join('\n');
}

export function buildLoraTrainingScript(): string {
  return `#!/usr/bin/env python3
"""
Forge Engine v1 — 2B-Parameter QLoRA Fine-Tuning Script (External GPU)

Requirements (install on a CUDA GPU machine with 12GB+ VRAM):
    pip install torch transformers datasets peft accelerate bitsandbytes

Usage:
    python forge_train_2b_lora.py \\
        --base-model /path/to/your-local-2b-checkpoint \\
        --dataset forge-training-dataset.jsonl \\
        --output-dir ./forge-2b-lora

Notes:
- Uses 4-bit NF4 quantization + LoRA adapters so a ~2B parameter model fits
  comfortably on a single consumer/cloud GPU (e.g., 12GB-24GB VRAM).
- Supply your own local or permissively licensed ~2B base checkpoint via
  --base-model.
"""
import argparse
import json
import torch
from datasets import Dataset
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
    DataCollatorForLanguageModeling,
    Trainer,
    TrainingArguments,
)


def load_jsonl(path: str) -> Dataset:
    rows = []
    with open(path, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            item = json.loads(line)
            prompt = (
                f"### Instruction:\\n{item.get('instruction', '')}\\n\\n"
                f"### Context:\\n{item.get('input', '')}\\n\\n"
                f"### Response:\\n{item.get('output', '')}"
            )
            rows.append({"text": prompt})
    if not rows:
        raise ValueError(f"No training records found in {path}")
    return Dataset.from_list(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="Fine-tune a ~2B model with QLoRA on Forge JSONL data")
    parser.add_argument("--base-model", required=True, help="Local path or checkpoint ID of a ~2B base model")
    parser.add_argument("--dataset", default="forge-training-dataset.jsonl", help="Path to exported JSONL dataset")
    parser.add_argument("--output-dir", default="./forge-2b-lora", help="Where to save LoRA adapter weights")
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=2)
    parser.add_argument("--lr", type=float, default=2e-4)
    parser.add_argument("--max-length", type=int, default=1024)
    args = parser.parse_args()

    print(f"Loading dataset: {args.dataset}")
    dataset = load_jsonl(args.dataset)
    print(f"Loaded {len(dataset)} instruction-tuning examples")

    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
    )

    tokenizer = AutoTokenizer.from_pretrained(args.base_model, use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        quantization_config=bnb_config,
        device_map="auto",
    )
    model = prepare_model_for_kbit_training(model)

    lora_config = LoraConfig(
        r=16,
        lora_alpha=32,
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    )
    model = get_peft_model(model, lora_config)
    model.print_trainable_parameters()

    def tokenize_fn(batch):
        return tokenizer(
            batch["text"],
            truncation=True,
            max_length=args.max_length,
            padding="max_length",
        )

    tokenized = dataset.map(tokenize_fn, batched=True, remove_columns=["text"])

    training_args = TrainingArguments(
        output_dir=args.output_dir,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=args.batch_size,
        gradient_accumulation_steps=4,
        learning_rate=args.lr,
        lr_scheduler_type="cosine",
        warmup_ratio=0.05,
        logging_steps=10,
        save_strategy="epoch",
        bf16=torch.cuda.is_bf16_supported(),
        fp16=not torch.cuda.is_bf16_supported(),
        gradient_checkpointing=True,
        report_to="none",
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized,
        data_collator=DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False),
    )
    trainer.train()

    model.save_pretrained(args.output_dir)
    tokenizer.save_pretrained(args.output_dir)
    print(f"Saved Forge 2B LoRA adapter to {args.output_dir}")


if __name__ == "__main__":
    main()
`;
}
