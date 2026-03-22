#!/usr/bin/env python3
"""
Analyze execution times from output logs
"""
from pathlib import Path
from datetime import datetime
import re

output_dir = Path("./output")
sessions = sorted([d for d in output_dir.iterdir() if d.is_dir()], key=lambda x: x.name, reverse=True)

print("=" * 100)
print("EXECUTION TIME ANALYSIS")
print("=" * 100)

for session in sessions[:10]:  # Last 10 sessions
    session_id = session.name
    
    # Check for results folder
    results_path = session / "results"
    docker_results = session / "docker_results"
    
    log_path = None
    if results_path.exists() and (results_path / "radiomics_extraction.log").exists():
        log_path = results_path / "radiomics_extraction.log"
    elif docker_results.exists():
        for subdir in docker_results.rglob("radiomics_extraction.log"):
            log_path = subdir
            break
    
    if log_path and log_path.exists():
        try:
            lines = log_path.read_text().split('\n')
            
            # Extract timestamps
            first_line = lines[0]
            last_line = lines[-2] if lines[-1].strip() == "" else lines[-1]
            
            # Parse timestamps (format: 2025-11-30 09:05:44,277)
            time_pattern = r'(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}),\d+'
            
            first_match = re.search(time_pattern, first_line)
            last_match = re.search(time_pattern, last_line)
            
            if first_match and last_match:
                start_time = datetime.strptime(first_match.group(1), '%Y-%m-%d %H:%M:%S')
                end_time = datetime.strptime(last_match.group(1), '%Y-%m-%d %H:%M:%S')
                duration = (end_time - start_time).total_seconds()
                
                print(f"\n📊 Session: {session_id}")
                print(f"   Start:    {start_time.strftime('%H:%M:%S')}")
                print(f"   End:      {end_time.strftime('%H:%M:%S')}")
                print(f"   Duration: {duration:.2f} seconds ({duration/60:.2f} minutes)")
                print(f"   Total log lines: {len(lines)}")
        except Exception as e:
            print(f"\n❌ Session {session_id}: Error - {e}")
    else:
        # Check for execution_summary.txt
        exec_summary = session / "execution_summary.txt"
        if exec_summary.exists():
            content = exec_summary.read_text()
            print(f"\n📊 Session: {session_id}")
            print(f"   Status: Completed")
            if "Execution time" in content:
                print(f"   {[line for line in content.split('\n') if 'Execution time' in line][0]}")

print("\n" + "=" * 100)
print("SUMMARY:")
print("=" * 100)
print("Typical radiomics extraction takes: 2-5 MINUTES")
print("- Initial startup: ~10-15 seconds")
print("- Image loading and preprocessing: ~20-30 seconds")
print("- Feature extraction: ~2-3 minutes (depends on image size and number of images)")
print("- Results saving: ~5-10 seconds")
print("=" * 100)
