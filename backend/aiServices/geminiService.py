import sys
import json
import os
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Fix Windows UTF-8 encoding issues (prevents crashes on emojis like 🎉)
sys.stdin.reconfigure(encoding="utf-8")
sys.stdout.reconfigure(encoding="utf-8")

# Load variables from the .env file
load_dotenv()

# Exact match with your AICopywriterView.jsx <select> options
ALLOWED_FORMATS = {
    "Email Marketing Campaign Text",
    "High-Converting Facebook / Instagram Advertisement Copy",
    "Welcome Newsletter Notification Template",
}

def generate_ai_text(description, output_format):
    try:
        # 1. Validate input types
        if not isinstance(description, str) or not isinstance(output_format, str):
            return {
                "status": "error",
                "message": "Invalid input type. Both 'description' and 'format' must be text strings."
            }

        description = description.strip()
        output_format = output_format.strip()

        # 2. Check for empty or too-short descriptions
        if len(description) < 10:
            return {
                "status": "error",
                "message": "Description is too short. Please provide clear business details (at least 10 characters)."
            }

        # 3. Validate format against the exact frontend options (case-insensitive)
        matched_format = next(
            (fmt for fmt in ALLOWED_FORMATS if fmt.lower() == output_format.lower()),
            None
        )
        if not matched_format:
            allowed_list = ", ".join(sorted(ALLOWED_FORMATS))
            return {
                "status": "error",
                "message": f"Invalid format '{output_format}'. Allowed formats are: {allowed_list}."
            }

        # 4. Initialize Gemini Client (reads GEMINI_API_KEY from .env)
        client = genai.Client()

        system_instruction = (
            "You are an expert AI Content Copywriter built into the LeadGenie dashboard. "
            "Your ONLY purpose is to write high-converting, professional, business-focused copy "
            "strictly in the requested format.\n\n"
            "STRICT RULES:\n"
            "1. Only accept inputs related to business, marketing, sales, products, services, "
            "branding, startups, or corporate communication.\n"
            "2. If the user's input is NOT related to business (e.g., personal chit-chat, jokes, "
            "homework, cooking recipes, coding help, random gibberish, or unrelated topics), "
            "DO NOT generate copy. Respond with ONLY this exact text: INVALID_BUSINESS_INPUT\n"
            "3. Follow the exact requested format cleanly using markdown where appropriate."
        )

        user_prompt = f"""
        Format Requirement: {matched_format}
        Business Parameters / Details: {description}

        Please generate high-tier copy matching the requested format perfectly.
        Structure the layout cleanly using markdown rules where relevant.
        """

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.7,
            )
        )

        generated_text = (response.text or "").strip()

        # 5. Catch non-business rejections from Gemini
        if generated_text == "INVALID_BUSINESS_INPUT":
            return {
                "status": "error",
                "message": "Input rejected. Please provide details related only to business, marketing, products, or services."
            }

        if not generated_text:
            return {
                "status": "error",
                "message": "AI returned an empty response. Please try again with clearer business details."
            }

        return {"status": "success", "content": generated_text}

    except Exception as e:
        return {"status": "error", "message": f"AI generation failed: {str(e)}"}


if __name__ == "__main__":
    try:
        # Read from CLI argument if provided, otherwise fall back to stdin
        raw_input = sys.argv[1] if len(sys.argv) > 1 else sys.stdin.read()
        if not raw_input or not raw_input.strip():
            print(json.dumps({"status": "error", "message": "No input data provided to Python script."}))
            sys.exit(1)

        input_data = json.loads(raw_input)
        if not isinstance(input_data, dict):
            raise ValueError("Input JSON must be an object containing 'description' and 'format'.")

        desc = input_data.get("description", "")
        fmt = input_data.get("format", "")

        result = generate_ai_text(desc, fmt)
        print(json.dumps(result, ensure_ascii=False))
    except json.JSONDecodeError as err:
        print(json.dumps({"status": "error", "message": f"Invalid JSON input: {str(err)}"}))
    except Exception as err:
        print(json.dumps({"status": "error", "message": f"Python runtime error: {str(err)}"}))